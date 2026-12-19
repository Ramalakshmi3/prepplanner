const router = require('express').Router();
const requireAuth = require('../middleware/auth');
const { summary } = require('../controllers/statsController');

router.get('/', requireAuth, summary);

module.exports = router;
