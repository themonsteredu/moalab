import { Suspense } from 'react';
import { WorkspaceRecordGate } from '@/components/WorkspaceRecordGate';
import RecordScreen from '../../roles/[dutyId]/RoleDetailScreen';
export default function Page() {
  return (
    <WorkspaceRecordGate>
      <Suspense>
        <RecordScreen />
      </Suspense>
    </WorkspaceRecordGate>
  );
}
