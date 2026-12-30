import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { PageTitle, useAdminAction } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/admin/fields";
import { PostEngagement } from "@/components/PostEngagement";
import { getAdminPosts, createPost, updatePost, deletePost, type Post, type PostType } from "@/lib/posts";
import { uploadImage, uploadVideo, removeImage, removeVideo } from "@/lib/upload";

export const Route = createFileRoute("/_authenticated/admin/quotes")({
  component: AdminPosts,
});

function AdminPosts() {
  const list = useQuery({
    queryKey: ["admin", "posts"],
    queryFn: getAdminPosts,
  });

  const { run, busy } = useAdminAction([["admin"], ["posts"]]);

  const [type, setType] = useState<PostType>("text");
  const [editing, setEditing] = useState<string | null>(null);
  const [titleEn, setTitleEn] = useState("");
  const [titleHi, setTitleHi] = useState("");
  const [titleBn, setTitleBn] = useState("");
  const [contentEn, setContentEn] = useState("");
  const [contentHi, setContentHi] = useState("");
  const [contentBn, setContentBn] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [storagePath, setStoragePath] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"draft" | "published">("published");

  function resetForm() {
    setEditing(null);
    setTitleEn("");
    setTitleHi("");
    setTitleBn("");
    setContentEn("");
    setContentHi("");
    setContentBn("");
    setMediaUrl("");
    setStoragePath(null);
    setFile(null);
    setType("text");
    setStatus("published");
  }

  function editPost(post: Post) {
    setEditing(post.id);
    setType(post.post_type);
    setTitleEn(post.title_en);
    setTitleHi(post.title_hi);
    setTitleBn(post.title_bn);
    setContentEn(post.content_en);
    setContentHi(post.content_hi);
    setContentBn(post.content_bn);
    setMediaUrl(post.media_url);
    setStoragePath(post.storage_path);
    setStatus(post.status);
    setFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function savePost() {
    await run(async () => {
      if (type !== "text" && !file && !mediaUrl) {
        throw new Error("Please select a photo or video.");
      }

      let uploadedUrl = mediaUrl;
      let uploadedPath = storagePath;

      if (file) {
        const result =
          type === "photo"
            ? await uploadImage(file, "posts")
            : await uploadVideo(
                file,
                file.name.toLowerCase().endsWith(".webm") ? "webm" : "mp4",
                () => {},
              );

        uploadedUrl = result.url;
        uploadedPath = result.path;
      }

      const values = {
        post_type: type,
        title_en: titleEn.trim(),
        title_hi: titleHi.trim(),
        title_bn: titleBn.trim(),
        content_en: contentEn.trim(),
        content_hi: contentHi.trim(),
        content_bn: contentBn.trim(),
        media_url: type === "text" ? "" : uploadedUrl,
        storage_path: type === "text" ? null : uploadedPath,
        status,
        published_at:
          status === "published" ? new Date().toISOString() : null,
      };

      if (editing) {
        await updatePost(editing, values);
      } else {
        await createPost(values as Omit<Post, "id" | "created_at" | "updated_at">);
      }
    }, "Post saved successfully");

    resetForm();
  }

  async function removePost(post: Post) {
    if (!window.confirm("Are you sure you want to delete this post?")) return;

    await run(async () => {
      await deletePost(post.id);
      if (post.media_url) {
        if (post.post_type === "photo") await removeImage(post.media_url);
        if (post.post_type === "video") await removeVideo(post.media_url);
      }
    }, "Post deleted");
  }

  return (
    <div className="space-y-6">
      <PageTitle
        title="Post Management"
        description="Create and manage Text, Photo and Video Posts."
      />

      <section className="card-sacred space-y-4 p-4">
        <h2 className="text-xl font-semibold">
          {editing ? "Edit Post" : "Create New Post"}
        </h2>

        <div className="flex flex-wrap gap-2">
          {(["text", "photo", "video"] as const).map((value) => (
            <Button
              key={value}
              type="button"
              variant={type === value ? "default" : "outline"}
              onClick={() => {
                setType(value);
                setFile(null);
                setMediaUrl("");
                setStoragePath(null);
              }}
            >
              {value === "text" ? "Text Post" : value === "photo" ? "Photo Post" : "Video Post"}
            </Button>
          ))}
        </div>

        <h3 className="font-semibold">Title</h3>
        <TextField label="Title (English)" value={titleEn} onChange={setTitleEn} />
        <TextField label="Title (Hindi)" value={titleHi} onChange={setTitleHi} />
        <TextField label="Title (Bengali)" value={titleBn} onChange={setTitleBn} />

        <h3 className="font-semibold">Content / Caption</h3>
        <TextField label="Content / Caption (English)" multiline value={contentEn} onChange={setContentEn} />
        <TextField label="Content / Caption (Hindi)" multiline value={contentHi} onChange={setContentHi} />
        <TextField label="Content / Caption (Bengali)" multiline value={contentBn} onChange={setContentBn} />

        {type !== "text" && (
          <div className="space-y-2">
            <label className="block text-sm font-medium">
              {type === "photo" ? "Upload Photo" : "Upload Video (MP4 or WebM)"}
            </label>
            <input
              type="file"
              accept={type === "photo" ? "image/*" : "video/mp4,video/webm"}
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
            {mediaUrl && !file && (
              <p className="text-sm text-muted-foreground">Existing media is attached.</p>
            )}
            {file && (
              <p className="text-sm text-muted-foreground">{file.name}</p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-sm font-medium">Post Status</label>
          <select
            className="w-full rounded-md border bg-background p-2"
            value={status}
            onChange={(event) => setStatus(event.target.value as "draft" | "published")}
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => void savePost()}>
            {editing ? "Update Post" : "Save Post"}
          </Button>
          <Button variant="outline" onClick={resetForm}>
            Clear
          </Button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">All Posts</h2>

        {list.isLoading && <p>Loading posts...</p>}
        {list.error && <p className="text-destructive">Unable to load posts.</p>}

        {(list.data ?? []).map((post) => (
          <article key={post.id} className="card-sacred space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">
                {post.post_type.toUpperCase()} POST
              </span>
              <span className="text-sm">{post.status.toUpperCase()}</span>
            </div>

            <h3 className="font-semibold">{post.title_en || post.title_hi || post.title_bn}</h3>
            <p className="whitespace-pre-wrap">{post.content_en || post.content_hi || post.content_bn}</p>

            {post.media_url && post.post_type === "photo" && (
              <img src={post.media_url} alt={post.title_en || "Post image"} className="max-h-80 w-auto rounded-lg object-contain" />
            )}

            {post.media_url && post.post_type === "video" && (
              <video src={post.media_url} controls className="max-h-80 w-full rounded-lg" />
            )}

            <PostEngagement contentType="post" contentId={post.id} />

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => editPost(post)}>Edit</Button>
              <Button variant="destructive" onClick={() => void removePost(post)}>Delete</Button>
            </div>
          </article>
        ))}

        {!list.isLoading && (list.data ?? []).length === 0 && (
          <p className="card-sacred p-6 text-center text-muted-foreground">
            No posts yet.
          </p>
        )}
      </section>
    </div>
  );
}