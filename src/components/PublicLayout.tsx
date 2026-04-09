import { Outlet } from 'react-router-dom';
import TopHeader from '@/components/TopHeader';

export default function PublicLayout() {
  return (
    <>
      <TopHeader />
      <Outlet />
    </>
  );
}
