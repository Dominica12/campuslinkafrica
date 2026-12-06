import { Navigate, useSearchParams } from 'react-router-dom';

/** Keeps old /jamb/novel links working: admin previews (?novel=id) open that novel, others open the library. */
export default function LegacyNovelRedirect() {
  const [params] = useSearchParams();
  const id = params.get('novel');
  return <Navigate to={id ? `/novels/${id}` : '/novels'} replace />;
}
