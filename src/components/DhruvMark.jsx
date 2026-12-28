import dhruv from "../assets/dhruv.svg";

// Dhruv, the voice assistant for the desktop. It looks and works like Pip's mark.
export default function DhruvMark() {
  return <span className="pip-mark" title="Dhruv"><img src={dhruv} alt="Dhruv" width="28" height="28" className="is-square" /><span aria-hidden="true">Dhruv</span></span>;
}
