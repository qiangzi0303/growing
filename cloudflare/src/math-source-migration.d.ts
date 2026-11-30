declare module '*math-source-migration.js' {
 const migration:{KEY:string;parse(value:unknown):any;replaced(lesson:unknown):string[];obsolete(key:string,value:unknown,lesson:unknown):boolean;validate(previous:unknown,next:unknown):string|null};
 export default migration;
}
