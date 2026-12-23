import router from './routes.js';
import {startService} from '../../shared/start.js';
await startService('event-service', 3004, router);
