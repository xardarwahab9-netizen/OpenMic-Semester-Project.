import router from './routes.js';
import {startService} from '../../shared/start.js';
await startService('user-service', 3003, router);
