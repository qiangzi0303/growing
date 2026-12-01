interface ThermalQuestion {
 id: string; prompt: string; topic: string;
 type: 'choice' | 'multiple' | 'fill' | 'solution';
}
interface ThermalBank {
 unit: 'physics-8a-04'; subject: 'physics'; revision: string;
 variableCount: true; preserveHistory: true; preserveDiagnostics: true;
 nodes: string[]; questions: ThermalQuestion[];
 resources: Array<{documentId:string;title:string;url:string;sourceUrl:string;updatedAt:string;questionCount:number;sha256:string}>;
}
declare const thermal: {
 revision: string;
 bank(unit:string): ThermalBank | null;
 questions(nodeId:string): ThermalQuestion[];
};
export default thermal;
