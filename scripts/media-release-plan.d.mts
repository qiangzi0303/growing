export function digest(bytes: string | Uint8Array): string;
export function read(path: string): any;
export function mathQuestionMediaCatalog(items:any[]):Array<{unitId:string;questionId:string;contentHash:string;mode:string}>;
export function inside(root: string, path: string): string;
export function checkedFile(root: string, path: string, meta: {sha256:string;sizeBytes:number}): Buffer;
export function embedLesson(html:string, lesson:{id:string}, version:string):string;
export function writeCatalogs(root:string, items:any[]):Promise<void>;
export function collect(root:string, options?:{catalogs?:boolean;manifests?:string[]}):Promise<{schemaVersion:number;fingerprint:string;items:any[];skipped:any[]}>;
