import { useState } from 'react';
import '../styles.css';

/**
 * Keep transaction reference content in this configuration instead of adding
 * transaction-specific JSX. To add a new transaction/subsection, add an entry
 * to transactionReferenceData or add another object to a transaction's sections.
 */
const transactionReferenceData = [
	{
		id: 'visa-vss-mapping',
		network: 'VISA',
		title: 'VSS Release 2.2 mapping',
		description: 'Fixed positions used by the Visa reconciliation mapping.',
		sections: [
			{
				id: 'fixed-positions',
				title: 'Fixed positions',
				description: 'Field-to-record mapping and fixed character positions.',
				columns: [
					{ key: 'field', label: 'Mapping Field' },
					{ key: 'element', label: 'Data Element' },
					{ key: 'record', label: 'Record' },
					{ key: 'position', label: 'Position' },
				],
				rows: [
					{ id: 'card-number', field: 'Card Number', element: 'DE2', record: 'V22200', position: '97–115' },
					{ id: 'transaction-identifier', field: 'Transaction Identifier / TraceId', element: 'DE62.2', record: 'V22200', position: '44–58' },
					{ id: 'rrn', field: 'RRN', element: 'DE37', record: 'V22200', position: '63–74' },
					{ id: 'stan', field: 'STAN', element: 'DE11', record: 'V22200', position: '75–80' },
					{ id: 'transaction-amount', field: 'Transaction Amount', element: 'DE4', record: 'V22200', position: '116–127' },
					{ id: 'merchant-type', field: 'Merchant Type', element: 'DE18', record: 'V22220', position: '15–18' },
					{ id: 'acquiring-institution-id', field: 'Acquiring Institution ID', element: 'DE32', record: 'V22210', position: '19–29' },
					{ id: 'request-message-type', field: 'Request Message Type', element: '—', record: 'V22200', position: '85–88' },
					{ id: 'response-message-type', field: 'Response Message Type', element: '—', record: 'V22210', position: '107–110' },
					{ id: 'original-message-type', field: 'Original Message Type', element: 'Field 90 P1–4', record: 'V22225', position: '7–10' },
				],
			},
		],
	},
	{
		id: 'mastercard-preauthorization',
		network: 'MASTERCARD',
		title: '0100  -  Pre-authorisation',
		description: 'Mastercard simulator (MDS) reference data for pre-authorisation transactions.',
		sections: [
			{
				id: 'mds-preauthorization',
				title: 'MDS — Pre-authorisation',
				description: 'Reference fields for the pre-authorisation request. Add further subsections here for other pre-authorisation variants or lifecycle messages.',
				columns: [
					{ key: 'field', label: 'Field / Data Element' },
					{ key: 'description', label: 'Field Description' },
					{ key: 'format', label: 'Format' },
					{ key: 'sample', label: 'Sample Value' },
				],
				rows: [
					{ id: 'de2', field: 'DE2', description: 'Card number', format: '16 digit card number', sample: '4123412341234123' },
					{ id: 'de3', field: 'DE3', description: 'Proc Code', format: 'NA', sample: '00' },
					{ id: 'de4', field: 'DE4', description: 'Amount', format: '12 digit', sample: '000000007997' },
					{ id: 'de7', field: 'DE7', description: 'Date', format: 'MMDD', sample: '0907' },
					{ id: 'de11', field: 'DE11', description: 'STAN - System Trace Audit Number', format: '6 digit unique number', sample: '123001' },
					{ id: 'de14', field: 'DE14', description: 'Expiration Date', format: 'Card expiry date (YYMM)', sample: '2912' },
					{ id: 'de18', field: 'DE18', description: 'Merchant type', format: '4 digit merchant type number', sample: '5541' },
					{ id: 'de22', field: 'DE22', description: 'POS Entry', format: 'SE1 - 2 digit, SE2 - 1 digit', sample: '902' },
					{ id: 'de35', field: 'DE35', description: 'Track 2 data', format: '37 characters', sample: 'Can be acquired from the card embossing generation' },
					{ id: 'de37', field: 'DE37', description: 'RRN - Retrieval Reference Number', format: '12 digit unique identifier', sample: '797000100001' },
					{ id: 'de48-datasetid02-se92', field: 'DE48-DatasetID02-SE92', description: 'CVV / CVC2', format: '3 or 4 digit CVC on back of card', sample: '123' },
					{ id: 'de61-07', field: 'DE61-07', description: 'POS Tran Status', format: '2 digit transaction identifier', sample: '04 (for pre-auth)' },
					{ id: 'de63-se04', field: 'DE63-SE04', description: 'Banknet Reference Number - TraceID', format: '6 - 9 digit unique ID (padded from left)', sample: '940750001' },
				],
			},
		],
	},
	{
		id: 'mastercard-generalPurchase',
		network: 'MASTERCARD',
		title: '0200  -  General Purchase',
		description: 'Mastercard simulator (MDS) reference data for general purchase transactions.',
		sections: [
			{
				id: 'mds-general-purchase',
				title: 'MDS — General Purchase',
				description: 'Reference fields for the general purchase request. Add further subsections here for other general purchase variants or lifecycle messages.',
				columns: [
					{ key: 'field', label: 'Field / Data Element' },
					{ key: 'description', label: 'Field Description' },
					{ key: 'format', label: 'Format' },
					{ key: 'sample', label: 'Sample Value' },
				],
				rows: [
					{ id: 'de2', field: 'DE2', description: 'Card number', format: '16 digit card number', sample: '4123412341234123' },
					{ id: 'de3', field: 'DE3', description: 'Proc Code', format: 'NA', sample: '00' },
					{ id: 'de4', field: 'DE4', description: 'Amount', format: '12 digit', sample: '000000007997' },
					{ id: 'de7', field: 'DE7', description: 'Date', format: 'MMDD', sample: '0907' },
					{ id: 'de11', field: 'DE11', description: 'STAN - System Trace Audit Number', format: '6 digit unique number', sample: '123001' },
					{ id: 'de14', field: 'DE14', description: 'Expiration Date', format: 'Card expiry date (YYMM)', sample: '2912' },
					{ id: 'de18', field: 'DE18', description: 'Merchant type', format: '4 digit merchant type number', sample: '5541' },
					{ id: 'de22', field: 'DE22', description: 'POS Entry', format: 'SE1 - 2 digit, SE2 - 1 digit', sample: '902' },
					{ id: 'de35', field: 'DE35', description: 'Track 2 data', format: '37 characters', sample: 'Can be acquired from the card embossing generation' },
					{ id: 'de37', field: 'DE37', description: 'RRN - Retrieval Reference Number', format: '12 digit unique identifier', sample: '797000100001' },
					{ id: 'de48-datasetid02-se92', field: 'DE48-DatasetID02-SE92', description: 'CVV / CVC2', format: '3 or 4 digit CVC on back of card', sample: '123' },
					{ id: 'de61-07', field: 'DE61-07', description: 'POS Tran Status', format: '2 digit transaction identifier', sample: '04 (for pre-auth)' },
					{ id: 'de63-se04', field: 'DE63-SE04', description: 'Banknet Reference Number - TraceID', format: '6 - 9 digit unique ID (padded from left)', sample: '940750001' },
				],
			},
		],
	},
];

function ReferenceTable({ columns, rows }) {
	return (
		<div className="data-elements-table-wrap">
			<table className="data-elements-table">
				<thead>
					<tr>
						{columns.map((column) => (
							<th key={column.key} scope="col">{column.label}</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map((row) => (
						<tr key={row.id}>
							{columns.map((column) => (
								<td key={column.key}>{row[column.key] ?? '—'}</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

function ReferenceSection({ section }) {
	return (
		<section className="data-elements-subsection" aria-labelledby={`section-${section.id}`}>
			<div className="data-elements-subsection-heading">
				<h4 id={`section-${section.id}`}>{section.title}</h4>
				{section.description && <p>{section.description}</p>}
			</div>
			<ReferenceTable columns={section.columns} rows={section.rows} />
		</section>
	);
}

export default function DataElementsPage() {
	const [expandedTransaction, setExpandedTransaction] = useState(null);

	const toggleTransaction = (transactionId) => {
		setExpandedTransaction((current) => (
			current === transactionId ? null : transactionId
		));
	};

	return (
		<section className="page data-elements-page">
			<div className="pagehead">
				<div>
					<span className="eyebrow">NETWORK / MAPPING REFERENCE</span>
					<h2>Data Elements</h2>
				</div>
			</div>

			<div className="data-elements-accordion-list">
				{transactionReferenceData.map((transaction) => {
					const isExpanded = expandedTransaction === transaction.id;
					const panelId = `transaction-panel-${transaction.id}`;

					return (
						<article className={`data-elements-accordion ${isExpanded ? 'is-expanded' : ''}`} key={transaction.id}>
							<h3 className="data-elements-accordion-heading">
								<button
									type="button"
									className="data-elements-accordion-trigger"
									aria-expanded={isExpanded}
									aria-controls={panelId}
									onClick={() => toggleTransaction(transaction.id)}
								>
									<span className="data-elements-accordion-title">
										<span className="data-elements-network">{transaction.network}</span>
										<span>{transaction.title}</span>
									</span>
									<span className="data-elements-chevron" aria-hidden="true">{isExpanded ? '−' : '+'}</span>
								</button>
							</h3>

							{isExpanded && (
								<div className="data-elements-accordion-panel" id={panelId}>
									{transaction.description && <p className="data-elements-description">{transaction.description}</p>}
									{transaction.sections.map((section) => (
										<ReferenceSection key={section.id} section={section} />
									))}
								</div>
							)}
						</article>
					);
				})}
			</div>
		</section>
	);
}
