declare const reset:{
 VERSION:string;HEADER:string;UNITS:string[];NODES:Record<string,string[]>;
 isAffectedKey(key:string,value:string|null|object):boolean;
 sanitize(key:string,value:string|null,options?:{force?:boolean;manifest?:{version:string;questions:{id:string;unit:string}[]}|null}):{value:string|null;changed:boolean;reasons:string[]};
 cleanRound<T>(round:T):T;
 planStorage(storage:Storage):{version:string;alreadyApplied:boolean;changes:{key:string;action:string;reasons:string[]}[];blockers:{key:string;reason:string}[]};
 applyStorage(storage:Storage):{changed:number;alreadyApplied:boolean};
};
export default reset;
