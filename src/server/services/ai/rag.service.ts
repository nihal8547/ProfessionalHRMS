import path from 'path';
import fs from 'fs';

export class RAGService {
  private static laborLawContent: string | null = null;

  /**
   * Loads the static Markdown representation of the Qatar Labor Law and HR Policies.
   * In a more complex system, this would query a Vector DB.
   */
  public static loadKnowledgeBase(): string {
    if (this.laborLawContent) {
      return this.laborLawContent;
    }

    try {
      const kbPath = path.join(__dirname, '../../../assets/qatar_labor_law.md');
      
      if (fs.existsSync(kbPath)) {
        this.laborLawContent = fs.readFileSync(kbPath, 'utf8');
      } else {
        // Fallback dummy context if the file doesn't exist yet
        this.laborLawContent = `
# Qatar Labor Law - Core Principles
- Standard working hours: 8 hours per day, 48 hours per week.
- Ramadan hours for Muslim workers: 6 hours per day, 36 hours per week.
- Overtime rate: 125% for regular overtime, 150% for night/weekend overtime.
- Annual leave: Minimum 3 weeks if employed less than 5 years, 4 weeks if 5+ years.
- End of Service Gratuity: Minimum 3 weeks' basic salary for each year of service.
        `;
      }
      return this.laborLawContent;
    } catch (error) {
      console.error("Failed to load RAG knowledge base", error);
      return "Knowledge base unavailable.";
    }
  }

  /**
   * Formats the RAG context for the LLM.
   */
  public static getRAGContext(): string {
    const content = this.loadKnowledgeBase();
    return `
      [KNOWLEDGE BASE - QATAR LABOR LAW & HR POLICIES]
      ${content}
      
      Instructions: Use the rules in this knowledge base to answer any policy-related questions.
    `;
  }
}
