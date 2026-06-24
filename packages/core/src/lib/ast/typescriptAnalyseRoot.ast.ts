import * as ts from 'typescript';

class TypescriptAnalyser {
  private builder: ts.SolutionBuilder<ts.EmitAndSemanticDiagnosticsBuilderProgram>;
  private allSourceFiles: ts.SourceFile[] = [];

  constructor() {
    const pathToConfig = ts.findConfigFile('.', ts.sys.fileExists);
    if (!pathToConfig) {
      throw new Error('Cannot find tsconfig.json path');
    }

    const solutionHost = ts.createSolutionBuilderHost(
      ts.sys,
      ts.createEmitAndSemanticDiagnosticsBuilderProgram,
    );

    this.builder = ts.createSolutionBuilder(solutionHost, [pathToConfig], {});
    this.extractAllFiles(solutionHost, pathToConfig);
  }

  private extractAllFiles(solutionHost: any, rootConfig: string) {
    const parsed = ts.readConfigFile(rootConfig, ts.sys.readFile);
    const parsedContent = ts.parseJsonConfigFileContent(
      parsed.config,
      ts.sys,
      '.',
    );

    if (parsedContent.projectReferences) {
      for (const ref of parsedContent.projectReferences) {
        this.extractAllFiles(solutionHost, ref.path);
      }
    }

    if (parsedContent.fileNames.length > 0) {
      const compilerHost = ts.createCompilerHost(parsedContent.options);
      const program = ts.createProgram({
        rootNames: parsedContent.fileNames,
        options: parsedContent.options,
        host: compilerHost,
      });

      this.allSourceFiles.push(...program.getSourceFiles());
    }
  }

  analyse(
    filePath: string,
    callback: (host: ts.CompilerHost, program: ts.Program) => void,
  ) {
    return;
  }

  printSourceFiles() {
    const fileNames = this.allSourceFiles.map((file) => file.fileName);
    const projectFiles = [...new Set(fileNames)].filter(
      (f) => !f.includes('node_modules'),
    );

    console.log(projectFiles);
  }
}

export const globalTsAnalyser = new TypescriptAnalyser();
