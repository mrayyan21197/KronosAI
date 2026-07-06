import { Router } from 'express';
import {
  bookScheduleSlot,
  getScheduleSlots,
} from '../controllers/schedule.controller';

const scheduleRouter = Router();

scheduleRouter.get('/:token/slots', getScheduleSlots);
scheduleRouter.post('/:token/book', bookScheduleSlot);

export default scheduleRouter;
