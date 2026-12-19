const router = require('express').Router();
const { body, param, query } = require('express-validator');
const requireAuth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { CATEGORIES } = require('../config/constants');
const ctrl = require('../controllers/topicController');

const idRule = param('id').isMongoId().withMessage('Invalid topic id');
const categoryRule = body('category').isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`);
const notesRule = body('notes').optional().isLength({ max: 2000 }).withMessage('Notes too long (max 2000)');

router.use(requireAuth);

router.get(
  '/',
  [
    query('category').optional().isIn(CATEGORIES).withMessage('Unknown category'),
    query('filter').optional().isIn(['all', 'due', 'learning', 'mastered']).withMessage('Unknown filter'),
  ],
  validate,
  ctrl.list
);

router.get('/due', ctrl.due);

router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 120 }).withMessage('Title too long (max 120)'),
    categoryRule.optional(),
    notesRule,
    body('confidence').optional().isInt({ min: 1, max: 5 }).withMessage('Confidence must be 1-5').toInt(),
    body('reviewNow').optional().isBoolean().withMessage('reviewNow must be true or false').toBoolean(),
  ],
  validate,
  ctrl.create
);

router.put(
  '/:id',
  [
    idRule,
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty').isLength({ max: 120 }),
    categoryRule.optional(),
    notesRule,
  ],
  validate,
  ctrl.update
);

router.delete('/:id', [idRule], validate, ctrl.remove);

router.post(
  '/:id/review',
  [idRule, body('rating').isInt({ min: 1, max: 4 }).withMessage('Rating must be 1-4').toInt()],
  validate,
  ctrl.review
);

module.exports = router;
