const Stripe = require("stripe");
const mongoose = require("mongoose");
const crypto = require("crypto");
const Order = require("../models/Order");

const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("Stripe secret key is not configured");
  }

  return new Stripe(process.env.STRIPE_SECRET_KEY);
};

const getExpectedStripeAmount = (items) => {
  let total = 0;

  for (const item of items || []) {
    if (
      !Number.isFinite(item.price) ||
      item.price < 0 ||
      item.price > 1000000 ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 100
    ) {
      return null;
    }

    const unitAmount = Math.round(item.price * 100);
    if (!Number.isSafeInteger(unitAmount)) return null;

    total += unitAmount * item.quantity;
    if (!Number.isSafeInteger(total)) return null;
  }

  return total;
};

const getOrderForCheckout = async (orderId, userId) => {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const order = await Order.findOne({ _id: orderId, userId });

    if (!order) {
      return { error: "not_found" };
    }

    if (order.status === "Cancelled") {
      return { error: "cancelled" };
    }

    if (order.paymentStatus !== "Pending") {
      return { error: "not_pending" };
    }

    if (order.stripeSessionId) {
      const stripe = getStripe();
      const session = await stripe.checkout.sessions.retrieve(
        order.stripeSessionId
      );

      if (session.status === "open" && session.url) {
        return { order, session };
      }

      if (session.status !== "expired") {
        return { error: "session_not_reusable" };
      }

      const checkoutAttemptId = crypto.randomUUID();
      const rotatedOrder = await Order.findOneAndUpdate(
        {
          _id: order._id,
          userId,
          status: { $ne: "Cancelled" },
          paymentStatus: "Pending",
          stripeSessionId: session.id,
          checkoutAttemptId: order.checkoutAttemptId
        },
        {
          $set: {
            stripeSessionId: null,
            checkoutAttemptId
          }
        },
        { new: true }
      );

      if (rotatedOrder) return { order: rotatedOrder, checkoutAttemptId };
      continue;
    }

    if (order.checkoutAttemptId) {
      return { order, checkoutAttemptId: order.checkoutAttemptId };
    }

    const checkoutAttemptId = crypto.randomUUID();
    const claimedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        userId,
        status: { $ne: "Cancelled" },
        paymentStatus: "Pending",
        stripeSessionId: null,
        checkoutAttemptId: null
      },
      { $set: { checkoutAttemptId } },
      { new: true }
    );

    if (claimedOrder) return { order: claimedOrder, checkoutAttemptId };
  }

  return { error: "checkout_busy" };
};

const recordReconciliationIssue = async (orderId, issue) => {
  const result = await Order.updateOne(
    { _id: orderId },
    { $addToSet: { paymentReconciliationIssues: issue } }
  );

  if (result.matchedCount !== 1) {
    throw new Error("Could not persist payment reconciliation issue");
  }
};

const expireSessionForCancelledOrder = async (
  stripe,
  order,
  sessionId,
  referenceId
) => {
  try {
    const currentSession = await stripe.checkout.sessions.retrieve(sessionId);
    if (currentSession.status === "open") {
      await stripe.checkout.sessions.expire(sessionId);
    }
  } catch (expireError) {
    await recordReconciliationIssue(order._id, {
      source: "checkout",
      referenceId,
      stripeSessionId: sessionId,
      reason: "CANCELLED_ORDER_SESSION_EXPIRATION_FAILED",
      expectedAmount: null,
      receivedAmount: null,
      expectedCurrency: null,
      receivedCurrency: null,
      createdAt: new Date()
    });

    console.error("Could not expire Checkout session for cancelled order:", {
      orderId: order._id.toString(),
      sessionId,
      attemptId: referenceId,
      error: expireError.message
    });
  }
};

const createCheckoutSession = async (req, res) => {
  try {
    const { orderId } = req.body || {};

    if (
      typeof orderId !== "string" ||
      !mongoose.Types.ObjectId.isValid(orderId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID"
      });
    }

    if (!process.env.FRONTEND_URL) {
      return res.status(500).json({
        success: false,
        message: "Frontend URL is not configured"
      });
    }

    const initialOrder = await Order.findOne({
      _id: orderId,
      userId: req.userId
    });

    if (!initialOrder) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    if (initialOrder.status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cancelled orders cannot be paid"
      });
    }

    if (initialOrder.paymentStatus !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "This order is not awaiting payment"
      });
    }

    if (!initialOrder.items || initialOrder.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Order contains no items"
      });
    }

    const currency = (process.env.STRIPE_CURRENCY || "inr").toLowerCase();
    if (!["inr", "usd"].includes(currency)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported payment currency"
      });
    }

    const lineItems = [];
    for (const item of initialOrder.items) {
      if (
        !Number.isFinite(item.price) ||
        item.price < 0 ||
        item.price > 1000000 ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid order item details"
        });
      }

      const unitAmount = Math.round(item.price * 100);
      if (!Number.isSafeInteger(unitAmount)) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment amount"
        });
      }

      lineItems.push({
        price_data: {
          currency,
          product_data: { name: item.name },
          unit_amount: unitAmount
        },
        quantity: item.quantity
      });
    }

    const checkout = await getOrderForCheckout(orderId, req.userId);
    if (checkout.error === "not_found") {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    if (checkout.error === "cancelled") {
      return res.status(409).json({
        success: false,
        message: "Cancelled orders cannot be paid"
      });
    }
    if (checkout.error === "not_pending") {
      return res.status(409).json({
        success: false,
        message: "This order is not awaiting payment"
      });
    }
    if (checkout.error === "session_not_reusable") {
      return res.status(409).json({
        success: false,
        message: "The existing payment session is already complete or unavailable"
      });
    }
    if (checkout.error) {
      return res.status(409).json({
        success: false,
        message: "Checkout is being prepared. Please retry shortly."
      });
    }

    if (checkout.session) {
      const latestOrder = await Order.findOne({
        _id: orderId,
        userId: req.userId
      });

      if (!latestOrder || latestOrder.status === "Cancelled") {
        if (latestOrder) {
          await expireSessionForCancelledOrder(
            getStripe(),
            latestOrder,
            checkout.session.id,
            latestOrder.checkoutAttemptId || checkout.session.id
          );
        }
        return res.status(409).json({
          success: false,
          message: "Order was cancelled while checkout was being prepared"
        });
      }

      if (latestOrder.paymentStatus !== "Pending") {
        return res.status(409).json({
          success: false,
          message: "This order is not awaiting payment"
        });
      }

      return res.status(200).json({
        success: true,
        checkoutUrl: checkout.session.url,
        sessionId: checkout.session.id
      });
    }

    const { order } = checkout;
    let checkoutAttemptId = checkout.checkoutAttemptId;
    const stripe = getStripe();
    const createSession = (attemptId) => stripe.checkout.sessions.create(
      {
        mode: "payment",
        payment_method_types: ["card"],
        line_items: lineItems,
        client_reference_id: order._id.toString(),
        metadata: {
          orderId: order._id.toString(),
          userId: req.userId.toString()
        },
        success_url:
          `${process.env.FRONTEND_URL}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.FRONTEND_URL}/payment-cancelled`
      },
      {
        idempotencyKey: `sappbite_order_${order._id}_${attemptId}`
      }
    );

    let session;
    for (let createAttempt = 0; createAttempt < 4; createAttempt += 1) {
      session = await createSession(checkoutAttemptId);

      if (session.status === "open" && session.url) break;
      if (session.status !== "expired") {
        return res.status(409).json({
          success: false,
          message: "The payment session is no longer available"
        });
      }

      const nextAttemptId = crypto.randomUUID();
      const rotatedOrder = await Order.findOneAndUpdate(
        {
          _id: order._id,
          userId: req.userId,
          status: { $ne: "Cancelled" },
          paymentStatus: "Pending",
          stripeSessionId: null,
          checkoutAttemptId
        },
        { $set: { checkoutAttemptId: nextAttemptId } },
        { new: true }
      );

      if (rotatedOrder) {
        checkoutAttemptId = nextAttemptId;
        continue;
      }

      const latestOrder = await Order.findOne({
        _id: order._id,
        userId: req.userId
      });

      if (!latestOrder || latestOrder.status === "Cancelled") {
        return res.status(409).json({
          success: false,
          message: "Order was cancelled while checkout was being created"
        });
      }

      if (latestOrder.stripeSessionId) {
        const currentSession = await stripe.checkout.sessions.retrieve(
          latestOrder.stripeSessionId
        );
        if (currentSession.status === "open" && currentSession.url) {
          return res.status(200).json({
            success: true,
            checkoutUrl: currentSession.url,
            sessionId: currentSession.id
          });
        }
      }

      if (
        latestOrder.checkoutAttemptId &&
        latestOrder.checkoutAttemptId !== checkoutAttemptId
      ) {
        checkoutAttemptId = latestOrder.checkoutAttemptId;
        continue;
      }

      return res.status(409).json({
        success: false,
        message: "Checkout is being refreshed. Please retry shortly."
      });
    }

    if (!session || session.status !== "open" || !session.url) {
      return res.status(409).json({
        success: false,
        message: "Unable to create an active payment session. Please retry."
      });
    }

    const storedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        userId: req.userId,
        status: { $ne: "Cancelled" },
        paymentStatus: "Pending",
        stripeSessionId: null,
        checkoutAttemptId
      },
      { $set: { stripeSessionId: session.id } },
      { new: true }
    );

    if (storedOrder) {
      const latestOrder = await Order.findOne({
        _id: order._id,
        userId: req.userId
      });

      if (!latestOrder || latestOrder.status === "Cancelled") {
        if (latestOrder) {
          await expireSessionForCancelledOrder(
            stripe,
            latestOrder,
            session.id,
            checkoutAttemptId
          );
        }
        return res.status(409).json({
          success: false,
          message: "Order was cancelled while checkout was being created"
        });
      }

      if (latestOrder.paymentStatus !== "Pending") {
        return res.status(409).json({
          success: false,
          message: "This order is not awaiting payment"
        });
      }

      return res.status(200).json({
        success: true,
        checkoutUrl: session.url,
        sessionId: session.id
      });
    }

    const latestOrder = await Order.findOne({
      _id: order._id,
      userId: req.userId
    });

    if (latestOrder?.status === "Cancelled") {
      await expireSessionForCancelledOrder(
        stripe,
        latestOrder,
        session.id,
        checkoutAttemptId
      );

      return res.status(409).json({
        success: false,
        message: "Order was cancelled while checkout was being created"
      });
    }

    if (latestOrder?.stripeSessionId === session.id) {
      return res.status(200).json({
        success: true,
        checkoutUrl: session.url,
        sessionId: session.id
      });
    }

    try {
      const currentSession = await stripe.checkout.sessions.retrieve(session.id);
      if (currentSession.status === "open") {
        await stripe.checkout.sessions.expire(session.id);
      }
    } catch (expireError) {
      console.error("Could not expire unclaimed Checkout session:", {
        orderId: order._id.toString(),
        sessionId: session.id,
        attemptId: checkoutAttemptId,
        error: expireError.message
      });
    }

    return res.status(409).json({
      success: false,
      message: "Checkout changed while the payment session was being created"
    });
  } catch (error) {
    console.error("Stripe checkout error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to create payment session"
    });
  }
};

const stripeWebhook = async (req, res) => {
  let event;

  try {
    if (!process.env.STRIPE_WEBHOOK_SECRET) {
      console.error("Stripe webhook secret is not configured");
      return res.status(500).send("Webhook configuration missing");
    }

    const signature = req.headers["stripe-signature"];
    if (!signature) {
      return res.status(400).send("Missing Stripe signature");
    }

    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (error) {
    console.error("Stripe webhook verification failed:", error.message);
    return res.status(400).send("Invalid webhook signature");
  }

  if (event.type !== "checkout.session.completed") {
    return res.status(200).json({ received: true });
  }

  const session = event.data.object;
  if (session.payment_status !== "paid") {
    return res.status(200).json({ received: true });
  }

  try {
    const metadataOrderId = session.metadata?.orderId;
    const metadataUserId = session.metadata?.userId;
    const validOrderId =
      typeof metadataOrderId === "string" &&
      mongoose.Types.ObjectId.isValid(metadataOrderId);

    let order = await Order.findOne({ stripeSessionId: session.id });
    if (!order && validOrderId) {
      order = await Order.findById(metadataOrderId);
    }

    if (!order) {
      console.error("Stripe payment requires manual reconciliation:", {
        eventId: event.id,
        sessionId: session.id,
        reason: "NO_ASSOCIATED_ORDER"
      });
      return res.status(500).send("Payment could not be associated with an order");
    }

    const expectedCurrency = (process.env.STRIPE_CURRENCY || "inr").toLowerCase();
    const expectedAmount = getExpectedStripeAmount(order.items);
    const receivedAmount = Number.isSafeInteger(session.amount_total)
      ? session.amount_total
      : null;
    const receivedCurrency =
      typeof session.currency === "string" ? session.currency.toLowerCase() : null;

    let reason = null;
    if (
      !validOrderId ||
      metadataOrderId !== order._id.toString() ||
      typeof metadataUserId !== "string" ||
      metadataUserId !== order.userId.toString() ||
      session.mode !== "payment" ||
      session.client_reference_id !== order._id.toString() ||
      order.stripeSessionId !== session.id
    ) {
      reason = "PAYMENT_METADATA_OR_SESSION_MISMATCH";
    } else if (expectedAmount === null) {
      reason = "INVALID_SAVED_ORDER_AMOUNT";
    } else if (
      receivedAmount !== expectedAmount ||
      receivedCurrency !== expectedCurrency
    ) {
      reason = "PAYMENT_AMOUNT_OR_CURRENCY_MISMATCH";
    }

    if (reason) {
      await recordReconciliationIssue(order._id, {
        source: "webhook",
        referenceId: event.id,
        stripeSessionId: session.id,
        reason,
        expectedAmount,
        receivedAmount,
        expectedCurrency,
        receivedCurrency,
        createdAt: new Date(event.created * 1000)
      });

      console.error("Stripe payment recorded for reconciliation:", {
        orderId: order._id.toString(),
        eventId: event.id,
        sessionId: session.id,
        reason
      });

      return res.status(200).json({
        received: true,
        reconciliationRequired: true
      });
    }

    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        userId: order.userId,
        stripeSessionId: session.id,
        paymentStatus: "Pending",
        status: { $ne: "Cancelled" }
      },
      { $set: { paymentStatus: "Paid" } },
      { new: true }
    );

    if (updatedOrder) {
      return res.status(200).json({ received: true });
    }

    const latestOrder = await Order.findById(order._id);
    if (
      latestOrder?.paymentStatus === "Paid" &&
      latestOrder.stripeSessionId === session.id
    ) {
      return res.status(200).json({ received: true });
    }

    const reasonAfterRace = latestOrder?.status === "Cancelled"
      ? "PAID_SESSION_FOR_CANCELLED_ORDER"
      : "ORDER_CHANGED_BEFORE_PAYMENT_UPDATE";

    await recordReconciliationIssue(order._id, {
      source: "webhook",
      referenceId: event.id,
      stripeSessionId: session.id,
      reason: reasonAfterRace,
      expectedAmount,
      receivedAmount,
      expectedCurrency,
      receivedCurrency,
      createdAt: new Date(event.created * 1000)
    });

    console.error("Stripe payment recorded for reconciliation:", {
      orderId: order._id.toString(),
      eventId: event.id,
      sessionId: session.id,
      reason: reasonAfterRace
    });

    return res.status(200).json({
      received: true,
      reconciliationRequired: true
    });
  } catch (error) {
    console.error("Webhook processing error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Webhook processing failed"
    });
  }
};

module.exports = {
  createCheckoutSession,
  stripeWebhook
};
