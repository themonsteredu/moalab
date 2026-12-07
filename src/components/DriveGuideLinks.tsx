import { Icon } from './Icon';
import type { Guide, GuideFolder, Program } from '@/lib/internalWorkspace';

type Original = Pick<Guide, 'id' | 'app_id' | 'file_name' | 'file_url'> & { pdf_available?: boolean };

export function DriveGuideLinks({ files, folder, programs }: {
  files: Original[];
  folder: GuideFolder | null;
  programs?: Pick<Program, 'id' | 'title'>[];
}) {
  const names = new Map(programs?.map((p) => [p.id, p.title]));
  return (
    <div className="mw-drive-guides">
      <div className="mw-panel-head">
        <h3>강사지도안 <small>{files.length}개</small></h3>
        {folder && <a className="mw-text" href={folder.url} target="_blank" rel="noreferrer"
          title={folder.name}>구글 드라이브 폴더 열기 ↗</a>}
      </div>
      {files.length ? (
        <div className="mw-guide-links">
          {[...files].sort((a, b) => a.file_name.localeCompare(b.file_name, 'ko')).map((f) => (
            <div key={f.id} className="mw-drive-row">
              <a href={f.file_url} target="_blank" rel="noreferrer" title="구글 드라이브 원본 열기">
                <Icon name="doc" size={17} />
                <span>{names.has(f.app_id) && <small>{names.get(f.app_id)}</small>}{f.file_name}</span>
                <span aria-hidden>↗</span>
              </a>
              {f.pdf_available && <a className="mw-pdf" href={'/guides/' + f.id + '?view=pdf'} target="_blank" rel="noreferrer" aria-label={f.file_name + ' 모아랩 PDF 보기'}>모아랩 PDF 보기</a>}
            </div>
          ))}
        </div>
      ) : <p className="mw-empty">연결된 드라이브 지도안이 없습니다.</p>}
    </div>
  );
}
