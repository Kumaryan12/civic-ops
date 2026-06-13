interface ReportBoxProps {
  text: string;
}

export default function ReportBox({ text }: ReportBoxProps) {
  return <div className="report-box">{text}</div>;
}