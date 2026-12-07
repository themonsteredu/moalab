import { Suspense } from 'react';
import { WorkspaceRecordGate } from '@/components/WorkspaceRecordGate';
import DocumentScreen from '../../../roles/[dutyId]/document/DutyDocumentScreen';
export default function Page() {
  return (
    <WorkspaceRecordGate>
      <Suspense>
        <DocumentScreen />
      </Suspense>
    </WorkspaceRecordGate>
  );
}
