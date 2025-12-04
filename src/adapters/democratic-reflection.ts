import type { ExternalAdapter, RawData, AnalysisResult } from '@/types';

/**
 * DemocraticReflection API Adapter
 * Fetches experiment data and analysis from DemocraticReflection platform
 * Files available: analysis.json, transcript.json, reflections.csv, cards.json
 */
class DemocraticReflectionAdapter implements ExternalAdapter {
  private backendUrl: string;
  private availableFiles: string[] = ['analysis.json', 'transcript.json', 'reflections.csv', 'cards.json'];

  constructor(backendUrl: string = 'http://localhost:5000/api/dr') {
    this.backendUrl = backendUrl;
  }

  /**
   * Get available files for an event
   */
  getAvailableFiles(): string[] {
    return [...this.availableFiles];
  }

  /**
   * Get friendly label for file type
   */
  getFileLabel(filename: string): string {
    const labels: Record<string, string> = {
      'analysis.json': 'Analysis',
      'transcript.json': 'Transcript',
      'reflections.csv': 'Reflections',
      'cards.json': 'Cards',
    };
    return labels[filename] || filename;
  }

  /**
   * Fetch a specific file from a DR event
   */
  async fetchFile(eventId: string, filename: string): Promise<any> {
    console.log(`[DRAdapter] Fetching file ${filename} for event: ${eventId}`);

    try {
      const url = `${this.backendUrl}/events/${eventId}/files/${filename}`;
      const response = await fetch(url);

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(error.message || `Failed to fetch file: ${response.statusText}`);
      }

      // Parse based on file type
      if (filename.endsWith('.json')) {
        return await response.json();
      } else if (filename.endsWith('.csv')) {
        const text = await response.text();
        return this.parseCSVText(text);
      } else {
        return await response.text();
      }
    } catch (error) {
      console.error(`[DRAdapter] Error fetching file ${filename}:`, error);
      throw new Error(
        `Failed to fetch DR file ${filename}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Fetch all available files for an event
   */
  async fetchAllFiles(eventId: string): Promise<{
    eventId: string;
    files: Record<string, any>;
  }> {
    console.log(`[DRAdapter] Fetching all files for event: ${eventId}`);

    try {
      const url = `${this.backendUrl}/events/${eventId}/files`;
      const response = await fetch(url);

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(error.message || `Failed to fetch files: ${response.statusText}`);
      }

      const data = await response.json();

      // Parse CSV files
      if (data.files && data.files['reflections.csv'] && typeof data.files['reflections.csv'] === 'string') {
        data.files['reflections.csv'] = this.parseCSVText(data.files['reflections.csv']);
      }

      return data;
    } catch (error) {
      console.error('[DRAdapter] Error fetching all files:', error);
      throw new Error(
        `Failed to fetch DR files for event ${eventId}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Parse CSV text to array of objects
   */
  private parseCSVText(csvText: string): any[] {
    const lines = csvText.trim().split('\n');
    if (lines.length === 0) return [];

    const headers = lines[0].split(',').map((h) => h.trim());
    const data: any[] = [];

    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;

      const values = lines[i].split(',').map((v) => v.trim());
      const row: any = {};

      headers.forEach((header, index) => {
        row[header] = values[index];
      });

      data.push(row);
    }

    return data;
  }

  async fetchRaw(eventId: string | number): Promise<RawData> {
    console.log(`[DRAdapter] Fetching raw data for event: ${eventId}`);

    try {
      // Fetch all available files
      const allFiles = await this.fetchAllFiles(eventId.toString());

      // Extract transcript title if available
      let title = `DR Event ${eventId}`;
      if (allFiles.files['transcript.json']) {
        title = allFiles.files['transcript.json'].title || title;
      }

      return {
        id: eventId,
        eventId: eventId.toString(),
        title,
        files: allFiles.files,
        availableFiles: this.availableFiles.filter((f) => allFiles.files[f] !== null),
        metadata: {
          source: 'DemocraticReflection',
          eventId: eventId.toString(),
          fetchedAt: new Date().toISOString(),
        },
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('[DRAdapter] Error fetching data:', error);
      throw new Error(
        `Failed to fetch DR data for event ${eventId}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  async fetchAnalysis(eventId: string | number, options?: any): Promise<AnalysisResult> {
    console.log(`[DRAdapter] Fetching analysis for event: ${eventId}`, options);

    try {
      // Fetch the analysis.json file
      const analysisData = await this.fetchFile(eventId.toString(), 'analysis.json');

      return {
        summary: analysisData.summary || `Analysis of DR event ${eventId}`,
        ...analysisData,
      };
    } catch (error) {
      console.error('[DRAdapter] Error fetching analysis:', error);
      // Return a basic summary if analysis file is not available
      return {
        summary: `DR Event ${eventId} analysis`,
      };
    }
  }

  async fetchBulk(experimentIds: (string | number)[]): Promise<RawData[]> {
    console.log(`[DRAdapter] Fetching bulk data for ${experimentIds.length} experiments`);

    const promises = experimentIds.map((id) => this.fetchRaw(id));
    return Promise.all(promises);
  }

  /**
   * Parse CSV data from uploaded file
   */
  async parseCSV(file: File): Promise<RawData[]> {
    console.log(`[DRAdapter] Parsing CSV file: ${file.name}`);

    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const text = e.target?.result as string;
          const lines = text.split('\n');

          // Simple CSV parsing (assumes header row)
          const headers = lines[0].split(',').map((h) => h.trim());
          const data: RawData[] = [];

          for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;

            const values = lines[i].split(',').map((v) => v.trim());
            const row: any = {};

            headers.forEach((header, index) => {
              row[header] = values[index];
            });

            data.push({
              id: `csv-row-${i}`,
              ...row,
              source: 'DemocraticReflection',
              importedFrom: file.name,
            });
          }

          resolve(data);
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  }

  /**
   * Parse JSON data from uploaded file
   */
  async parseJSON(file: File): Promise<RawData[]> {
    console.log(`[DRAdapter] Parsing JSON file: ${file.name}`);

    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const text = e.target?.result as string;
          const json = JSON.parse(text);

          // Ensure it's an array
          const data = Array.isArray(json) ? json : [json];

          resolve(
            data.map((item, index) => ({
              id: item.id || `json-item-${index}`,
              ...item,
              source: 'DemocraticReflection',
              importedFrom: file.name,
            }))
          );
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  }
}

// Export singleton instance
export const drAdapter = new DemocraticReflectionAdapter();
