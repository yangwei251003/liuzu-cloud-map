import { PortalDemoRepository } from "@/lib/portal/demo-repository";
import type { PortalUser, Submission } from "@/lib/portal/types";

export function SubmissionRevisions({ submission, viewer }: { submission: Submission; viewer: PortalUser }) {
  const revisions = PortalDemoRepository.getRevisions(submission, viewer);
  if (!revisions.length) return null;
  return (
    <section aria-label="重提版本对照" className="space-y-2 text-sm text-stone-800">
      <h3 className="font-semibold">重提版本对照 · 只读</h3>
      {revisions.slice().reverse().map(({ event, revision }, index) => (
        <details key={event.id} className="rounded-xl border border-stone-200 bg-stone-50 p-3">
          <summary className="cursor-pointer font-medium">
            第 {revisions.length - index} 次重提 · {new Date(event.createdAt).toLocaleString("zh-CN", { hour12: false })}
          </summary>
          {revision ? (
            <div className="mt-3 space-y-3 text-xs leading-6 [overflow-wrap:anywhere]">
              {revision.reviewNote && <p className="text-rose-800">退回意见 · {revision.reviewNote}</p>}
              {(["name", "summary"] as const).map((field) => (
                <div key={field}>
                  <p className="font-semibold">
                    {field === "name" ? "项目名称" : "亮点摘要"}
                    {revision.before[field] === revision.after[field] ? " · 未更改" : " · 已修改"}
                  </p>
                  <dl className="grid gap-2 sm:grid-cols-2">
                    <div className="rounded-lg bg-white p-2">
                      <dt className="font-medium text-stone-600">退回时</dt>
                      <dd className="whitespace-pre-wrap">{revision.before[field]}</dd>
                    </div>
                    <div className="rounded-lg bg-emerald-50 p-2">
                      <dt className="font-medium text-emerald-800">重提时</dt>
                      <dd className="whitespace-pre-wrap">{revision.after[field]}</dd>
                    </div>
                  </dl>
                </div>
              ))}
              <details>
                <summary className="cursor-pointer font-medium">查看前版其他资料</summary>
                <p className="whitespace-pre-wrap">{revision.before.description}</p>
                <p>地址 · {revision.before.address}</p>
                <p>位置 · {revision.before.latitude}, {revision.before.longitude}</p>
                <p>时间 · {"timeDescription" in revision.before ? revision.before.timeDescription : revision.before.openingHours}</p>
                <p>费用 · {revision.before.priceText}</p>
                <p>联系 · {revision.before.contact || "未填写"}</p>
                <p>分类 · {revision.before.category}</p>
                {"bookingMethod" in revision.before && <p>预约 · {revision.before.bookingMethod} · 名额 {revision.before.capacity ?? "未填写"}</p>}
                <p>标签 · {("tags" in revision.before ? revision.before.tags : revision.before.serviceTags).join("、")}</p>
                <p>图片 · {revision.before.images.length} 张</p>
              </details>
            </div>
          ) : <p className="mt-2 text-xs">旧记录未保存前版内容，仅可查看流转历史。</p>}
        </details>
      ))}
    </section>
  );
}
