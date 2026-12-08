export function itemFingerprint(item:any):string;
export function initializeIndex(root:string):void;
export function enqueueManifests(root:string,manifests:string[]):Promise<{event:string;queued:number}>;
export function prepareIncremental(root:string):Promise<any>;
export function recordPublished(root:string,item:any):void;
export function acknowledgePlan(root:string,plan:any):void;
