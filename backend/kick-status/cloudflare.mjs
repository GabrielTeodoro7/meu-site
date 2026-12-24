import { DurableObject } from 'cloudflare:workers';
import worker, { KickStatus } from './worker.mjs';

export class KickStatusObject extends DurableObject {
  constructor(ctx,env) {
    super(ctx,env);
    this.service = new KickStatus(ctx,env);
  }

  fetch() {
    return this.service.fetch();
  }
}

export default worker;
