import { preprocess } from "./preprocess.js";
import pool from "./db.js";

function collectPositions(tokens) {
    const map = new Map();

    for (let i = 0; i < tokens.length; i++) {
        const term = tokens[i];

        if (map.has(term)) {
            map.get(term).push(i);
        }
        else {
            map.set(term, [i])
        }
    }
    return map;
}

// Transaction

const client = await pool.connect();

try {
    await client.query("BEGIN");

    await client.query("TRUNCATE postings, terms RESTART IDENTITY CASCADE");

    const result = await client.query(
        "SELECT id, title, body FROM documents"
    );
    const documents = result.rows;

    let counter = 0;
    for (const doc of documents) {
        const tokens = preprocess(`${doc.title} ${doc.body}`);
        const termMap = collectPositions(tokens);
        counter++;
        if (counter % 100 === 0) {
            console.log(`Indexed ${counter}/${documents.length} documents`);
        }

        for (const [term, positions] of termMap) {
            const frequency = positions.length;
            const result = await client.query(
                `INSERT INTO terms (term, document_frequency)
         VALUES ($1, 1)
         ON CONFLICT (term)
         DO UPDATE SET document_frequency =
             terms.document_frequency + 1
         RETURNING id`,
                [term]
            );
            const termId = result.rows[0].id;

            await client.query(
                `INSERT INTO postings (term_id, document_id, term_frequency, positions)
        VALUES ($1, $2, $3, $4)`,
                [termId, doc.id, frequency, positions]
            )
        }
    }

    await client.query("COMMIT");

} catch (error) {

    await client.query("ROLLBACK");
    console.error(error);

} finally {

    client.release();
    await pool.end();

}
