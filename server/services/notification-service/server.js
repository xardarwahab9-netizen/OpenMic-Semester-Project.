import router from './routes.js';
import {startService} from '../../shared/start.js';
await startService('notification-service', 3006, router);
