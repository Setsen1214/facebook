"use client";

import { useCallback, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { SkeletonList } from "@/components/ui/Skeleton";
import { Toast } from "@/components/ui/Toast";
import { common } from "@/lib/i18n/mn/common";
import { ui } from "@/lib/i18n/mn/ui";

const k = ui.kit;

export function UiKitDemo() {
  const [modal, setModal] = useState(false);
  const [toast, setToast] = useState(false);
  const closeToast = useCallback(() => setToast(false), []);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-gray-900">{k.title}</h1>
      <Card title={k.buttons}>
        <div className="flex flex-wrap gap-2">
          <Button>{k.primary}</Button>
          <Button variant="secondary">{k.secondary}</Button>
          <Button variant="ghost">{k.ghost}</Button>
          <Button variant="danger">{k.danger}</Button>
          <Button disabled>{k.disabled}</Button>
          <Button loading>{k.loadingButton}</Button>
          <Button size="sm" onClick={() => setModal(true)}>{k.openModal}</Button>
          <Button size="sm" variant="secondary" onClick={() => setToast(true)}>{k.showToast}</Button>
        </div>
      </Card>
      <Card title={k.inputs}>
        <form className="flex flex-col gap-2" onSubmit={(e) => e.preventDefault()}>
          <Input label={k.nameLabel} hint={k.nameHint} name="name" autoComplete="name" required />
          <Input label={k.emailLabel} error={k.emailError} name="email" type="email" autoComplete="email" />
        </form>
      </Card>
      <Card title={k.badges}>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="success">{k.verified}</Badge>
          <Badge tone="warning">{k.pending}</Badge>
          <Badge>{k.cardTitle}</Badge>
          <Avatar name={k.sampleName} />
          <Avatar name={k.sampleName} size="lg" />
        </div>
      </Card>
      <Card title={k.cardTitle} footer={<Button variant="secondary">{common.showMore}</Button>}>
        <p>{k.cardBody}</p>
      </Card>
      <Card>
        <SkeletonList rows={2} />
        <EmptyState title={k.emptyTitle} description={k.emptyBody} />
      </Card>
      <Modal
        open={modal}
        title={k.modalTitle}
        onClose={() => setModal(false)}
        footer={<Button onClick={() => setModal(false)}>{common.confirm}</Button>}
      >
        <p>{k.modalBody}</p>
      </Modal>
      {toast && <Toast message={k.toastSaved} tone="success" onClose={closeToast} />}
    </div>
  );
}
