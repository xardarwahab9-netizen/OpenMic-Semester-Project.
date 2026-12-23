import router from './routes.js';
import {startService} from '../../shared/start.js';
await startService('auth-service', 3002, router);
