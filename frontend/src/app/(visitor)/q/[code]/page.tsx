import VisitorQrForm from '@/components/visitor/VisitorQrForm';

export default async function QrLinkPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <VisitorQrForm initialCode={code} />;
}
