import rateLimit from 'express-rate-limit';
import { body, validationResult } from 'express-validator';
import xss from 'xss';
import sanitizeHtml from 'sanitize-html';
import { Request, Response, NextFunction } from 'express';

// Rate limiting configurations
export const generalRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests',
    message: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 login attempts per windowMs
  message: {
    error: 'Too many login attempts',
    message: 'Too many login attempts from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const apiRateLimit = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 60, // Limit each IP to 60 API requests per minute
  message: {
    error: 'Rate limit exceeded',
    message: 'API rate limit exceeded, please slow down.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Input sanitization middleware
export const sanitizeInput = (req: Request, res: Response, next: NextFunction) => {
  try {
    // Only sanitize if there's actual data to sanitize
    if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
      req.body = sanitizeObject(req.body);
    }

    // Only sanitize query parameters if they exist
    if (req.query && typeof req.query === 'object' && Object.keys(req.query).length > 0) {
      req.query = sanitizeObject(req.query);
    }

    next();
  } catch (error) {
    console.error('Input sanitization error:', error);
    res.status(400).json({
      error: 'Invalid input',
      message: 'Request contains invalid or malicious content'
    });
  }
};

function sanitizeObject(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj === 'string') {
    // Remove XSS attempts and sanitize HTML
    let sanitized = xss(obj, {
      whiteList: {}, // No HTML tags allowed
      stripIgnoreTag: true,
      stripIgnoreTagBody: ['script']
    });
    
    // Additional sanitization for common injection patterns
    sanitized = sanitizeHtml(sanitized, {
      allowedTags: [],
      allowedAttributes: {},
      disallowedTagsMode: 'discard'
    });

    return sanitized.trim();
  }

  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }

  if (typeof obj === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(obj)) {
      // Sanitize the key as well
      const sanitizedKey = sanitizeObject(key);
      sanitized[sanitizedKey] = sanitizeObject(value);
    }
    return sanitized;
  }

  return obj;
}

// Validation rules for different endpoints
export const validateRegistration = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 8 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must be at least 8 characters with uppercase, lowercase, and number'),
  body('firstName')
    .isLength({ min: 1, max: 50 })
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage('First name must contain only letters, spaces, hyphens, and apostrophes'),
  body('lastName')
    .isLength({ min: 1, max: 50 })
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage('Last name must contain only letters, spaces, hyphens, and apostrophes'),
];

export const validateLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 1 })
    .withMessage('Password is required'),
];

export const validateAssessment = [
  body('month')
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12'),
  body('year')
    .isInt({ min: 2020, max: new Date().getFullYear() + 1 })
    .withMessage(`Year must be between 2020 and ${new Date().getFullYear() + 1}`),
  body('ratings')
    .isArray({ min: 1, max: 20 })
    .withMessage('Ratings must be an array with 1-20 items'),
  body('ratings.*.principle')
    .isIn(['BELONGING', 'IMPROVEMENT', 'CHOICE', 'EQUALITY', 'PREDICTABILITY', 'SIGNIFICANCE'])
    .withMessage('Invalid BICEPS principle'),
  body('ratings.*.subCategory')
    .isIn([
      'COMMUNITY', 'COMMUNITY_WELLBEING', 'CONNECTION',
      'PROGRESS_TOWARDS_PURPOSE', 'IMPROVING_LIVES_OF_OTHERS', 'PERSONAL_GROWTH',
      'CHOICE_FLEXIBILITY', 'AUTONOMY', 'DECISION_MAKING',
      'ACCESS_TO_RESOURCES', 'ACCESS_TO_INFORMATION', 'EQUAL_RECIPROCITY', 'FAIR_DECISIONS',
      'RESOURCES_CERTAINTY', 'TIME_CERTAINTY', 'FUTURE_CHALLENGES', 'DIRECTION_CONSISTENCY',
      'STATUS', 'VISIBILITY', 'RECOGNITION'
    ])
    .withMessage('Invalid BICEPS sub-category'),
  body('ratings.*.currentRating')
    .isIn(['LOW', 'MEDIUM', 'HIGH'])
    .withMessage('Current rating must be LOW, MEDIUM, or HIGH'),
  body('ratings.*.importance')
    .isIn(['LOW', 'MEDIUM', 'HIGH'])
    .withMessage('Importance must be LOW, MEDIUM, or HIGH'),
  body('ratings.*.improvementIdeas')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Improvement ideas must be less than 1000 characters'),
];

export const validateTeam = [
  body('name')
    .isLength({ min: 1, max: 100 })
    .matches(/^[a-zA-Z0-9\s\-_\.]+$/)
    .withMessage('Team name must be 1-100 characters and contain only letters, numbers, spaces, hyphens, underscores, and periods'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description must be less than 500 characters'),
];

// Validation error handler middleware
export const handleValidationErrors = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(error => ({
      field: error.type === 'field' ? error.path : 'unknown',
      message: error.msg,
      value: error.type === 'field' ? error.value : undefined
    }));

    return res.status(400).json({
      error: 'Validation failed',
      message: 'Please check your input and try again',
      details: formattedErrors
    });
  }

  next();
};

// Security headers middleware
export const securityHeaders = (req: Request, res: Response, next: NextFunction) => {
  // Set security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  
  // Content Security Policy
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // Note: In production, remove unsafe-inline and unsafe-eval
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-ancestors 'none'"
  ].join('; '));

  next();
};

// Audit logging middleware
export const auditLog = (action: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const originalSend = res.send;
    
    res.send = function(data) {
      // Log the action after successful response
      if (res.statusCode < 400) {
        console.log(`[AUDIT] ${new Date().toISOString()} - User: ${req.user?.id || 'anonymous'} - Action: ${action} - IP: ${req.ip} - User-Agent: ${req.get('User-Agent')}`);
      }
      
      return originalSend.call(this, data);
    };

    next();
  };
};

// SQL injection prevention (additional layer beyond Prisma's built-in protection)
export const preventSQLInjection = (req: Request, res: Response, next: NextFunction) => {
  const sqlInjectionPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\s+)/gi,
    /(\b(OR|AND)\s+\d+\s*=\s*\d+)/gi,
    /(;\s*DROP|;\s*DELETE|;\s*INSERT)/gi,
    /(\-\-\s|\#\s|\/\*.*\*\/)/g
  ];

  const checkForSQLInjection = (value: any): boolean => {
    if (typeof value === 'string') {
      return sqlInjectionPatterns.some(pattern => pattern.test(value));
    }
    if (Array.isArray(value)) {
      return value.some(item => checkForSQLInjection(item));
    }
    if (typeof value === 'object' && value !== null) {
      return Object.values(value).some(val => checkForSQLInjection(val));
    }
    return false;
  };

  // Check query parameters
  if (req.query && checkForSQLInjection(req.query)) {
    return res.status(400).json({
      error: 'Invalid input',
      message: 'Request contains potentially malicious content'
    });
  }

  // Check request body
  if (req.body && checkForSQLInjection(req.body)) {
    return res.status(400).json({
      error: 'Invalid input',
      message: 'Request contains potentially malicious content'
    });
  }

  next();
};
