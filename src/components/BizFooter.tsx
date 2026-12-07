// 모든 화면 아래의 사업자 정보 (전자상거래법 표시 사항)
// 값은 배포 설정(NEXT_PUBLIC_BIZ_*)에서 채운다. 비어 있으면 표시하지 않는다.
export const BIZ = {
  name: process.env.NEXT_PUBLIC_BIZ_NAME || '',
  owner: process.env.NEXT_PUBLIC_BIZ_OWNER || '',
  number: process.env.NEXT_PUBLIC_BIZ_NUMBER || '',
  mailorder: process.env.NEXT_PUBLIC_BIZ_MAILORDER || '',
  address: process.env.NEXT_PUBLIC_BIZ_ADDRESS || '',
  contact: process.env.NEXT_PUBLIC_BIZ_CONTACT || '',
};

export default function BizFooter() {
  const parts = [
    BIZ.name && `상호 ${BIZ.name}`,
    BIZ.owner && `대표 ${BIZ.owner}`,
    BIZ.number && `사업자등록번호 ${BIZ.number}`,
    BIZ.mailorder && `통신판매업 ${BIZ.mailorder}`,
    BIZ.address && `주소 ${BIZ.address}`,
    BIZ.contact && `문의 ${BIZ.contact}`,
  ].filter(Boolean) as string[];
  if (parts.length === 0) return null;
  return <p className="biz">{parts.join(' | ')}</p>;
}
