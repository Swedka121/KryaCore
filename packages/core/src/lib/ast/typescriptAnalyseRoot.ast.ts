import { Project } from 'ts-morph';

export class AstAnalyser {
  private project_: Project;

  constructor() {
    this.project_ = new Project();
  }

  get project() {
    return this.project_;
  }
}
