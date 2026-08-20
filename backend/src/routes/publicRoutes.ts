import { Router } from 'express';
import { 
    getParties,
    getCandidates,
    getElectionResults,
    getElections
} from '../controllers/publicController';

const router = Router();

router.get('/parties', getParties);
router.get('/candidates', getCandidates);
router.get('/elections', getElections);
router.get('/election/:id/results', getElectionResults);

export default router;
