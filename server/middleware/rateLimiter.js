import rateLimit from 'express-rate-limit';

const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    skip: () => process.env.NODE_ENV === 'test',
    // Hosts also send a `Forwarded` header. X-Forwarded-For is the one used here.
    validate: { forwardedHeader: false },
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: {
            code: 'RATE_LIMIT',
            message: 'Too many requests, please try again later.',
        },
    },
});

export default apiLimiter;
