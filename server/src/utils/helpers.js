export function generateMatricNo(programmeCode, yearOfEntry, sequence) {
  const seq = String(sequence).padStart(3, '0');
  return `${programmeCode}/${yearOfEntry}/${seq}`;
}

export function generateReceiptNo() {
  const year = new Date().getFullYear();
  const seq = String(Math.floor(Math.random() * 99999)).padStart(5, '0');
  return `RCP/${year}/${seq}`;
}

export function generateInvoiceNo() {
  const year = new Date().getFullYear();
  const seq = String(Math.floor(Math.random() * 99999)).padStart(5, '0');
  return `INV/${year}/${seq}`;
}

export function calculateGPA(results, totalCreditUnits) {
  if (!totalCreditUnits || totalCreditUnits === 0) return 0;
  const totalGradePoints = results.reduce((sum, r) => sum + (r.gpq || 0), 0);
  return Math.round((totalGradePoints / totalCreditUnits) * 100) / 100;
}

export function calculateCGPA(allSemesterResults) {
  let totalGradePoints = 0;
  let totalCredits = 0;

  for (const semester of allSemesterResults) {
    totalGradePoints += semester.gpq || 0;
    totalCredits += semester.credit_units || 0;
  }

  if (totalCredits === 0) return 0;
  return Math.round((totalGradePoints / totalCredits) * 100) / 100;
}

export function paginatedResponse(rows, total, page, limit) {
  return {
    data: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash, ...sanitized } = user;
  return sanitized;
}

/**
 * Recursively converts snake_case object keys to camelCase.
 * Handles nested objects, arrays, and leaves Date/null/primitives untouched.
 * MySQL rows come back snake_case (e.g. first_name); the frontend expects
 * camelCase (e.g. firstName), so any controller returning raw rows should
 * pass the payload through this before sending the response.
 */
export function toCamelCase(input) {
  if (Array.isArray(input)) {
    return input.map((item) => toCamelCase(item));
  }
  if (input !== null && typeof input === 'object' && !(input instanceof Date)) {
    return Object.fromEntries(
      Object.entries(input).map(([key, value]) => {
        const camelKey = key.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
        return [camelKey, toCamelCase(value)];
      }),
    );
  }
  return input;
}