import router from './routes.js';
import {startService} from '../../shared/start.js';
await startService('booking-service', 3005, router);
