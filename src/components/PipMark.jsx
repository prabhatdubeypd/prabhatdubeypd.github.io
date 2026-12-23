import pip from "../assets/pip.svg";

// Pip, the face of Pip Lab. Menus that drop down also show the name.
export default function PipMark() {
  return <span className="pip-mark" title="Pip Lab"><img src={pip} alt="Pip Lab" width="28" height="28" /><span aria-hidden="true">Pip Lab</span></span>;
}
