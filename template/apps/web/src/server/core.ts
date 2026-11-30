import {
  createProjectCore,
  type ProjectCoreFacade,
} from "@repo/core/project";
import { kitConfig } from "../../../../kit.config.ts";
import { loadWebEnv } from "../env.ts";

let project: ProjectCoreFacade | null = null;

/** Lazy project core — demo actions for the web porte d'entrée. */
export function getProjectCore(): ProjectCoreFacade {
  if (!project) {
    loadWebEnv();
    project = createProjectCore({
      limits: { actionTimeoutMs: kitConfig.timeouts.actionMs },
      auditExtraMetaKeys: kitConfig.audit.extraMetaKeys,
    });
  }
  return project;
}
