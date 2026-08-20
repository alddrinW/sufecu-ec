import { Router } from 'express';
import multer from 'multer';
import { 
    createParty, 
    createCandidate, 
    createElection,
    uploadVoterRoll,
    bulkUpload,
    auditElection
} from '../controllers/adminController';

const router = Router();

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, '../uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ storage });

router.post('/party', upload.single('logo'), createParty);
router.post('/candidate', upload.fields([{ name: 'photo', maxCount: 1 }, { name: 'plan', maxCount: 1 }]), createCandidate);
router.post('/election', createElection);
router.post('/election/:id/voter-roll', upload.single('csv'), uploadVoterRoll);
router.post('/bulk', upload.single('json'), bulkUpload);
router.get('/audit/:id', auditElection);

export default router;
