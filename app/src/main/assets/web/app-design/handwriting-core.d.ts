interface HandwritingDocument {
 version: 1; subject: string; unitId: string; mode: 'essay' | 'solution'; prompt: string;
 pages: Array<Array<{tool:'pen'|'eraser';width:number;points:Array<[number,number,number]>}>>;
 revision: number; recognition: unknown; grades: unknown[]; updatedAt: string;
}
declare const core: { create(subject:string,unitId:string,prompt?:string):HandwritingDocument; validate(value: unknown): boolean; grade(value: unknown): boolean; KEY: RegExp; PREFIX: string; units(subject: string): string[]; knowledgeNodes: Record<string, string>; knowledgeUnits: Record<string,Record<string,string>>; nodeUnit(id:string): string | undefined };
export default core;
