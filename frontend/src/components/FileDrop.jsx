import { useRef, useState } from "react";

/** A box that accepts one file by drag-and-drop or by clicking. */
export default function FileDrop({ id, inputId, placeholder, fileName, onFile }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);

  return (
    <>
      <div
        id={id}
        className={over ? "drop over" : "drop"}
        role="button"
        tabIndex={0}
        onClick={() => input.current.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]);
        }}
      >
        {fileName ? `📄 ${fileName}` : placeholder}
      </div>
      <input
        ref={input}
        id={inputId}
        type="file"
        hidden
        onChange={(e) => {
          const file = e.target.files[0];
          e.target.value = ""; // otherwise choosing the same file again fires no change event
          if (file) onFile(file);
        }}
      />
    </>
  );
}
