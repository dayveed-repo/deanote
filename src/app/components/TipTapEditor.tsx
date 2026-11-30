"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import Document from "@tiptap/extension-document";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import Heading from "@tiptap/extension-heading";

import {
  BulletList,
  ListItem,
  TaskItem,
  TaskList,
} from "@tiptap/extension-list";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import Strike from "@tiptap/extension-strike";
import TextAlign from "@tiptap/extension-text-align";
import Bold from "@tiptap/extension-bold";
import Code from "@tiptap/extension-code";
import Highlight from "@tiptap/extension-highlight";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Italic from "@tiptap/extension-italic";
import { Placeholder, UndoRedo } from "@tiptap/extensions";

import {
  LuHeading3,
  LuHeading2,
  LuHeading1,
  LuBold,
  LuItalic,
  LuUnderline,
  LuAlignLeft,
  LuAlignCenter,
  LuAlignRight,
  LuList,
  LuListChecks,
  LuCode,
  LuHighlighter,
  LuStrikethrough,
} from "react-icons/lu";
import { BsStars } from "react-icons/bs";
import StarterKit from "@tiptap/starter-kit";
import Image from "next/image";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import promptAI from "../config/aiModel";

const Tiptap = ({
  noteId,
  setNote,
  note,
}: {
  noteId: string;
  note: {
    [key: string]: any;
  } | null;
  setNote: React.Dispatch<
    React.SetStateAction<{
      [key: string]: any;
    } | null>
  >;
}) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Document,
      Paragraph,
      Text,
      Heading.configure({
        levels: [1, 2, 3],
      }),
      Placeholder.configure({
        placeholder: "Write something …",
      }),
      // UndoRedo,
      BulletList,
      ListItem,
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Color,
      TextStyle,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Bold,
      Code,
      Highlight.configure({ multicolor: true }),
      Underline,
      Link,
      Italic,
      Strike,
    ],
    content: note?.content || "",
    onUpdate: (editor) => {
      setNote({ ...note, content: editor.editor.getHTML() });
    },
    editorProps: {
      attributes: {
        class: "focus:outline-none",
      },
    },
    // Don't render immediately on the server to avoid SSR issues
    immediatelyRender: false,
    autofocus: true,
  });

  const [, setTick] = useState(0);
  const [processing, setprocessing] = useState(false);

  useEffect(() => {
    if (!editor) return;

    const update = () => {
      setTick(Math.random());
    };

    // listen to selection changes or transactions
    editor.on("transaction", update); // fires for any change
    editor.on("selectionUpdate", update); // fires when cursor/selection changes

    return () => {
      editor.off("transaction", update);
      editor.off("selectionUpdate", update);
    };
  }, [editor]);

  if (!editor) {
    return <></>;
  }

  const AIQuery = async () => {
    if (!editor) return;

    try {
      const highlightedQuestion = editor.state.doc.textBetween(
        editor.state.selection.from,
        editor.state.selection.to
      );

      if (!highlightedQuestion) {
        return toast.error("Select a question in your note, then press Ask AI");
      }

      setprocessing(true);

      const queryRes = await fetch("/api/queryNote", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query: highlightedQuestion, noteId }),
      });
      const queryJson = await queryRes.json();

      if (!queryJson?.success || !queryJson?.answers) {
        // editor.chain().focus().insertContent(data.response).run();
        //  console.log(data);
        setprocessing(false);
        return toast.error("No response from AI.");
      }

      const prompt = `For question: ${highlightedQuestion} and with given content of ${queryJson.answers}, give me proper consise answer in HTML format. This answer should be strictly in relation to the given context and answer should not state that you are referencing a context`;

      const aiResponse = await promptAI(prompt);
      let fullResponse = "";

      for await (const chunk of aiResponse) {
        if (chunk.text) {
          fullResponse += chunk.text;
        }
      }

      // Models often wrap HTML answers in a ```html fence; strip only the fence
      const cleanedResponse = fullResponse
        .replace(/^\s*```(?:html)?\s*/i, "")
        .replace(/\s*```\s*$/, "")
        .replaceAll("<>", "");

      const allcontent = editor.getHTML();
      editor.commands.setContent(allcontent + cleanedResponse);

      setprocessing(false);
    } catch (error) {
      toast.error("Failed to fetch AI response.");
      setprocessing(false);
      console.log(error);
    }
  };

  return (
    <section
      aria-label="Note editor"
      className="flex-[1_1_560px] min-w-0 bg-surface border border-line rounded-[20px] overflow-hidden flex flex-col"
    >
      <div
        role="toolbar"
        aria-label="Formatting"
        className="gap-x-1.5 gap-y-2 flex items-center px-3 py-2.5 flex-wrap border-b border-line bg-[#fbfafe] [&>div]:pr-2 [&>div]:border-r [&>div]:border-line"
      >
        <div className="flex items-center space-x-1.5">
          <button
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 1 }).run()
            }
            className={`editor-icon 
              ${editor?.isActive("heading", { level: 1 }) ? "is-active" : ""}
              `}
          >
            <LuHeading1 />
          </button>
          <button
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 2 }).run()
            }
            className={`editor-icon
              ${editor?.isActive("heading", { level: 2 }) ? "is-active" : ""}
              `}
          >
            <LuHeading2 />
          </button>
          <button
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 3 }).run()
            }
            className={`editor-icon
              ${editor?.isActive("heading", { level: 3 }) ? "is-active" : ""}
              `}
          >
            <LuHeading3 />
          </button>
        </div>

        <div className="flex items-center space-x-1.5">
          <button
            onClick={() => editor?.chain().focus().toggleBold().run()}
            className={`editor-icon ${
              editor?.isActive("bold") ? "is-active" : ""
            }`}
          >
            <LuBold />
          </button>

          <button
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            className={`editor-icon ${
              editor?.isActive("italic") ? "is-active" : ""
            }`}
          >
            <LuItalic />
          </button>

          <button
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
            className={`editor-icon ${
              editor?.isActive("underline") ? "is-active" : ""
            }`}
          >
            <LuUnderline />
          </button>
        </div>

        <div className="flex items-center space-x-1.5">
          <button
            onClick={() =>
              editor?.chain().focus().toggleTextAlign("left").run()
            }
            className={`
              editor-icon
              ${editor?.isActive({ textAlign: "left" }) ? "is-active" : ""}
              `}
          >
            <LuAlignLeft />
          </button>
          <button
            onClick={() =>
              editor?.chain().focus().toggleTextAlign("center").run()
            }
            className={`
                editor-icon
                ${editor?.isActive({ textAlign: "center" }) ? "is-active" : ""}
              `}
          >
            <LuAlignCenter />
          </button>
          <button
            onClick={() =>
              editor?.chain().focus().toggleTextAlign("right").run()
            }
            className={`
              editor-icon
              ${editor?.isActive({ textAlign: "right" }) ? "is-active" : ""}
              `}
          >
            <LuAlignRight />
          </button>
        </div>

        <div className="flex items-center space-x-1.5">
          <button
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            className={`editor-icon ${
              editor?.isActive("bulletList") ? "is-active" : ""
            }`}
          >
            <LuList />
          </button>

          <button
            onClick={() => editor?.chain().focus().toggleTaskList().run()}
            className={`editor-icon ${
              editor?.isActive("taskList") ? "is-active" : ""
            }`}
          >
            <LuListChecks />
          </button>

          <button
            onClick={() => editor?.chain().focus().toggleCode().run()}
            className={`editor-icon ${
              editor?.isActive("code") ? "is-active" : ""
            }`}
          >
            <LuCode />
          </button>

          <button
            onClick={() =>
              editor
                ?.chain()
                .focus()
                .toggleHighlight({ color: "#7d54d5" })
                .run()
            }
            className={`
             editor-icon ${
               editor?.isActive("highlight", { color: "#7d54d5" })
                 ? "is-active"
                 : ""
             }`}
          >
            <LuHighlighter />
          </button>

          <button
            onClick={() => editor?.chain().focus().toggleStrike().run()}
            className={`editor-icon ${
              editor?.isActive("strike") ? "is-active" : ""
            }`}
          >
            <LuStrikethrough />
          </button>
        </div>

        <div className="ml-auto !border-0 !pr-0 flex items-center gap-3">
          {processing && (
            <p
              className="text-ink3 text-xs font-mono animate-pulse"
              aria-live="polite"
            >
              Thinking...
            </p>
          )}

          <button
            onClick={AIQuery}
            disabled={processing}
            title="Select a question in your note, then press Ask AI"
            className="flex items-center gap-2 h-9 px-3.5 rounded-[9px] bg-deep text-white text-[13px] font-semibold cursor-pointer transition-all hover:brightness-125 disabled:opacity-60"
          >
            <BsStars className="text-amber text-[15px]" />
            Ask AI
          </button>
        </div>
      </div>

      <EditorContent
        editor={editor}
        className="flex-1 min-h-[60vh] px-5 py-6 md:px-11 md:py-9"
      />
    </section>
  );
};

export default Tiptap;
