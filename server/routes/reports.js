const express = require('express');
const {
  dashboardStats,
  seniorCitizens,
  voterDemographics
} = require('../controllers/reportController');

const router = express.Router();


// router.use(auth);

router.get('/dashboard-stats', dashboardStats);
router.get('/senior-citizens', seniorCitizens);
router.get('/voter-demographics', voterDemographics);

module.exports = router;