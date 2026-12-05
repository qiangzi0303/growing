export interface MediaIdentity {
  questionId: string; unitId: string; studentId: string | null; contentHash: string;
  revision: number | null; figureVersion: number | null; topic: string;
  bankRevision: string; sourceKey: string; slotId: string;
}
export function mediaContent(question: Record<string, any>): unknown;
export function sha256(bytes: string | BufferSource): Promise<string>;
export function mediaIdentity(question: Record<string, any>, options?: {unitId?: string; studentId?: string | null; bankRevision?: string}): Promise<MediaIdentity>;
