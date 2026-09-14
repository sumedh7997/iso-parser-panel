console.log('=================================');
console.log('VISA Recon Portal - app.js loading');
console.log('=================================');

// ============================================================
// DEPENDENCIES
// ============================================================

const reconMapping = window.reconMapping;
const $ = id => document.getElementById(id);

let latest = {output: '', report: []};

// ============================================================
// STARTUP VALIDATION
// ============================================================

console.log('Checking dependencies...');

console.log('window.reconMapping:', window.reconMapping);

console.log('window.reconTemplate:',window.reconTemplate);

if (!window.reconMapping) {
	throw new Error('reconMapping is missing. Check mapping.js loading.');
}

if (!window.reconMapping.records) {
	throw new Error('reconMapping.records is missing.');
}

if (!window.reconTemplate) {
	throw new Error('reconTemplate is missing. Check ctf-template.js loading.');
}

console.log('Template loaded successfully.');

console.log('Template length:', window.reconTemplate.length);

console.log('Available mappings:', Object.keys(reconMapping.records));

// ============================================================
// TRANSACTION TIME PARSER
// ============================================================

function parseTranTime(value) {
	const trimmed = value.trim();
	const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?$/);

	if (!match) {
		throw new Error('TranTime must be YYYY-MM-DD HH:MM:SS with optional milliseconds.'	);
	}

	const [ , year, month, day, hour, minute, second] = match;

	const date = new Date(
		Number(year),
		Number(month) - 1,
		Number(day),
		Number(hour),
		Number(minute),
		Number(second)
	);

	if (
		date.getFullYear() !== Number(year) ||
		date.getMonth() + 1 !== Number(month) ||
		date.getDate() !== Number(day) ||
		date.getHours() !== Number(hour) ||
		date.getMinutes() !== Number(minute) ||
		date.getSeconds() !== Number(second)
	) {
		throw new Error('TranTime contains an invalid calendar date or time.');
	}

	return {
		settlementDate: `${month}${day}${year.slice(2)}`,
		onlineSettlementDate: `${year.slice(2)}${month}${day}`,
		vssProcessingDate: `${year.slice(2)}${month}${day}`,
		localDate: `${month}${day}`,
		localTime: `${hour}${minute}${second}`,
		transmissionDate: `${month}${day}`,
		transmissionTime: `${hour}${minute}${second}`
	};
}

// ============================================================
// AMOUNT ENCODER
// ============================================================

function encodeAmount(raw) {
	raw = raw.trim();

	if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) {
		throw new Error(
			'Amount must be a non-negative number with no more than two decimal places.'
		);
	}

	const [
		whole,
		fraction = ''
	] = raw.split('.');

	const cents =
		`${whole}${fraction.padEnd(2, '0')}`
			.replace(
				/^0+(?=\d)/,
				''
			)
		||
		'0';

	if (cents.length > 12) {
		throw new Error(
			'Amount exceeds the 12-character VISA amount field.'
		);
	}

	const signMap = ['{', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];

	return (
		cents.padStart(12, '0').slice(0, -1)	+ signMap[Number(cents.at(-1))]
	);
}

// ============================================================
// INPUT VALIDATION
// ============================================================

function validate(values) {
	const errors = [];

	if (!/^\d{12,19}$/.test(values.pan)) {
		errors.push('Card number must contain 12–19 digits.');
	}

	if (!/^\d{15}$/.test(values.traceId)) {
		errors.push('TraceId must be exactly 15 digits.');
	}

	if (
		!/^\d{12}$/.test(
			values.rrn
		)
	) {

		errors.push(
			'RRN must be exactly 12 digits.'
		);
	}


	if (
		!/^\d{1,6}$/.test(
			values.stan
		)
	) {

		errors.push(
			'STAN must contain 1–6 digits.'
		);
	}


	if (

		values.merchantType

		&&

		!/^\d{4}$/.test(
			values.merchantType
		)
	) {

		errors.push(
			'Merchant Type must be four digits when supplied.'
		);
	}


	if (

		values.acquirerId

		&&

		!/^\d+$/.test(
			values.acquirerId
		)
	) {

		errors.push(
			'Acquiring Institution ID must be numeric when supplied.'
		);
	}


	return errors;
}


// ============================================================
// FIXED WIDTH PATCH
// ============================================================

function patch(
	line,
	start,
	end,
	value
) {

	value = String(value);


	const width =

		end - start + 1;


	if (line.length < end) {

		throw new Error(

			`Record ${line.slice(0, 6)} is ${line.length} characters long, `

			+

			`but mapping requires position ${end}.`
		);
	}


	if (value.length > width) {

		throw new Error(

			`${line.slice(0, 6)} positions `

			+

			`${start}–${end} cannot hold "${value}".`
		);
	}


	return (

		line.slice(
			0,
			start - 1
		)

		+

		value.padEnd(
			width,
			' '
		)

		+

		line.slice(end)
	);
}


// ============================================================
// PATCH RECORDS
// ============================================================

function patchRecords(
	template,
	fields,
	patchV22260
) {

	console.log(
		'Starting record patching...'
	);


	if (!template) {

		throw new Error(
			'CTF template is empty.'
		);
	}


	const newline =

		template.includes('\r\n')

			?

			'\r\n'

			:

			'\n';


	const lines =

		template.split(
			/\r?\n/
		);


	console.log(
		'Total records:',
		lines.length
	);


	const seen =

		new Set();


	const report = [];


	const output = lines.map(

		original => {


			if (!original) {

				return original;
			}


			const record =

				original
					.slice(0, 6)
					.trim();


			console.log(
				'Processing record:',
				record,
				'Length:',
				original.length
			);


			const defs =

				reconMapping.records[record];


			if (!defs) {

				console.log(
					'No mapping for record:',
					record
				);


				return original;
			}


			if (

				record === 'V22260'

				&&

				!patchV22260
			) {

				console.log(
					'Skipping V22260'
				);


				return original;
			}


			seen.add(record);


			let line = original;


			for (

				const def

				of

				defs
			) {


				const value =

					fields[
					def.key
					];


				console.log(

					'Mapping:',

					record,

					def.key,

					`${def.start}-${def.end}`,

					value
				);


				if (

					def.optional

					&&

					(

						value === undefined

						||

						value === null

						||

						value === ''
					)
				) {

					console.log(
						'Skipping optional field:',
						def.key
					);


					continue;
				}


				if (

					value === undefined

					||

					value === null

					||

					value === ''
				) {

					throw new Error(

						`Missing value for "${def.key}" `

						+

						`required by ${record}.`
					);
				}


				line = patch(

					line,

					def.start,

					def.end,

					value
				);


				report.push({

					record,

					positions:

						`${def.start}–${def.end}`,

					value:

						String(value),

					confidence:

						def.confidence
				});
			}


			return line;
		}
	);


	console.log(
		'Records successfully patched:',
		Array.from(seen)
	);


	[

		'V22000',

		'V22200',

		'V22210'

	].forEach(

		record => {

			if (!seen.has(record)) {

				throw new Error(

					`CTF template is missing required ${record} record.`
				);
			}
		}
	);


	return {

		output:

			output.join(
				newline
			),

		report
	};
}


// ============================================================
// HTML RENDER HELPERS
// ============================================================

function render(
	type,
	text
) {

	return `

        <div class="status ${type}">

            ${text}

        </div>

    `;
}


function reportTable(rows) {

	return `

        <table class="derived-table">

            <thead>

                <tr>

                    <th>
                        Target
                    </th>

                    <th>
                        Value
                    </th>

                    <th>
                        Mapping status
                    </th>

                </tr>

            </thead>

            <tbody>

                ${rows.map(

		r => `

                        <tr>

                            <td>

                                ${r.record}

                                ${r.positions}

                            </td>

                            <td>

                                <code>

                                    ${r.value}

                                </code>

                            </td>

                            <td>

                                ${r.confidence}

                            </td>

                        </tr>

                    `

	).join('')}

            </tbody>

        </table>

    `;
}


// ============================================================
// DOWNLOAD HELPER
// ============================================================

function download(
	name,
	content,
	type = 'text/plain'
) {

	const blob =

		new Blob(

			[content],

			{
				type
			}
		);


	const url =

		URL.createObjectURL(
			blob
		);


	const a =

		document.createElement(
			'a'
		);


	a.href = url;

	a.download = name;


	document.body.appendChild(a);


	a.click();


	a.remove();


	setTimeout(

		() => {

			URL.revokeObjectURL(
				url
			);
		},

		100
	);
}


// ============================================================
// FORM SUBMISSION
// ============================================================

$('recon-form').addEventListener(

	'submit',

	event => {


		event.preventDefault();


		console.log(
			'Form submitted'
		);


		const values =

			Object.fromEntries(

				[

					'pan',

					'traceId',

					'rrn',

					'stan',

					'amount',

					'merchantType',

					'acquirerId'

				].map(

					id => [

						id,

						$(id).value.trim()

					]
				)
			);


		console.log(
			'Raw values:',
			values
		);


		const errors =

			validate(values);


		let dates;

		let amount;


		try {

			dates =

				parseTranTime(

					$('tranTime')
						.value
				);


			amount =

				encodeAmount(

					values.amount
				);
		}

		catch (error) {

			console.error(
				'Parsing error:',
				error
			);


			errors.push(
				error.message
			);
		}


		if (errors.length) {


			$('issues').innerHTML =

				errors.map(

					error =>

						render(

							'error',

							error
						)
				)

					.join('');


			$('summary').innerHTML =

				render(

					'error',

					'Generation blocked. Correct the items below.'
				);


			$('derived').innerHTML =

				'';


			$('actions').hidden =

				true;


			return;
		}


		// IMPORTANT:
		// Pad STAN only AFTER validation.

		values.stan =

			values.stan.padStart(
				6,
				'0'
			);


		Object.assign(

			values,

			dates,

			{

				amount
			}
		);


		console.log(
			'Final generation values:',
			values
		);


		try {


			latest =

				patchRecords(

					window.reconTemplate,

					values,

					$('patchV22260').checked
				);


			console.log(
				'Generation complete.'
			);


			console.log(
				'Output:',
				latest.output
			);


			$('output').value =

				latest.output;


			$('summary').innerHTML =

				render(

					'success',

					'Generated successfully.'
				);


			$('derived').innerHTML =

				`

                    <h3>
                        Derived from TranTime
                    </h3>

                `

				+

				reportTable(

					[

						{

							record:

								'V22200 settlement date',

							positions:

								'38–43',

							value:

								dates.settlementDate,

							confidence:

								'Confirmed'
						},

						{

							record:

								'V22210 local date/time',

							positions:

								'7–16',

							value:

								dates.localDate

								+

								dates.localTime,

							confidence:

								'Confirmed'
						},

						{

							record:

								'V22210 transmission date/time',

							positions:

								'82–91',

							value:

								dates.transmissionDate

								+

								dates.transmissionTime,

							confidence:

								'Operational rule'
						}

					]
				)

				+

				reportTable(
					latest.report
				);


			$('issues').innerHTML =

				'';


			$('actions').hidden =

				false;


		}

		catch (error) {


			console.error(
				'Generation error:',
				error
			);


			$('summary').innerHTML =

				render(

					'error',

					'Generation blocked.'
				);


			$('issues').innerHTML =

				render(

					'error',

					error.message
				);


			$('derived').innerHTML =

				'';


			$('actions').hidden =

				true;
		}

	}
);


// ============================================================
// COPY OUTPUT
// ============================================================

$('copy').addEventListener(

	'click',

	async () => {


		await navigator.clipboard.writeText(

			latest.output
		);


		$('summary').innerHTML =

			render(

				'success',

				'Generated output copied to clipboard.'
			);
	}
);


// ============================================================
// DOWNLOAD CTF
// ============================================================

$('download').addEventListener(

	'click',

	() => {


		download(

			'visa-recon-output.txt',

			latest.output
		);
	}
);


// ============================================================
// DOWNLOAD REPORT
// ============================================================

$('download-report').addEventListener(

	'click',

	() => {


		download(

			'visa-recon-audit.json',

			JSON.stringify(

				latest.report,

				null,

				2
			),

			'application/json'
		);
	}
);


console.log(
	'================================='
);

console.log(
	'app.js loaded successfully'
);

console.log(
	'================================='
);