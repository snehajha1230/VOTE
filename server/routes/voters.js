const express = require('express');
const {
  getAllVoters,
  searchByEPIC,
  searchByName,
  advancedSearch,
  addVoter,
  updateVoter,
  deleteVoter,
  generateVoterList
} = require('../controllers/voterController');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

router.get('/', getAllVoters);
router.get('/search/epic/:epic', searchByEPIC);
router.get('/search/name', searchByName);
router.get('/search/advanced', advancedSearch);
router.get('/generate-list', generateVoterList);
router.post('/', addVoter);
router.put('/:epic', updateVoter);
router.delete('/:epic', deleteVoter);

module.exports = router;