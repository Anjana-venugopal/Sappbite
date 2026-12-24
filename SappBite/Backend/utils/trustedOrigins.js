const getTrustedOrigins = () => {
  const candidates = [
    "https://anjana-venugopal.github.io",
    process.env.FRONTEND_URL,
    process.env.ADMIN_URL
  ];

  return [...new Set(candidates.flatMap((configuredOrigin) => {
    if (typeof configuredOrigin !== "string" || !configuredOrigin.trim()) {
      return [];
    }

    try {
      const parsedOrigin = new URL(configuredOrigin.trim());

      if (
        !["http:", "https:"].includes(parsedOrigin.protocol) ||
        parsedOrigin.username ||
        parsedOrigin.password ||
        parsedOrigin.pathname !== "/" ||
        parsedOrigin.search ||
        parsedOrigin.hash
      ) {
        return [];
      }

      return [parsedOrigin.origin];
    } catch {
      return [];
    }
  }))];
};

module.exports = getTrustedOrigins;
