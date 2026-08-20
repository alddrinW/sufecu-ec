import { Router } from 'express';
import {
    castVote,
    getVotingStatus
} from '../controllers/electionController';

const router = Router();

router.post('/:id/vote', castVote);
router.get('/:id/status', getVotingStatus);

export default router;
