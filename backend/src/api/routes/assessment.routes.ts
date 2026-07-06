import { Router } from 'express';
import {
  getAssessmentByToken,
  submitAssessmentByToken,
} from '../controllers/assessment.controller';

const assessmentRouter = Router();

assessmentRouter.get('/:token', getAssessmentByToken);
assessmentRouter.post('/:token/submit', submitAssessmentByToken);

export default assessmentRouter;
