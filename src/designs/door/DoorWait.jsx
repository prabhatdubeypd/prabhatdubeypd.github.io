/** The moment before the front door is ready: a small weight swinging on its rope. */
export default function DoorWait() {
  return (
    <div role="status" aria-label="Loading" style={{ position: "fixed", inset: 0, background: "#131416" }}>
      <svg width="100%" height="100%" viewBox="-100 0 200 200" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
        <g>
          <path d="M0 -20V84" stroke="#fff" strokeWidth="0.8" />
          <circle cy="90" r="6" fill="#ffe27a" />
          <animateTransform attributeName="transform" type="rotate" values="-9;9;-9" dur="2.4s" calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1" repeatCount="indefinite" />
        </g>
      </svg>
    </div>
  );
}
