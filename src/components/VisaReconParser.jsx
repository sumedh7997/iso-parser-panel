import {
	validatePan,
	validateTranTime,
	validateTraceId,
	validateRRN,
	validateSTAN,
	validateAmount,
	validateMerchantType,
	validateAcquirerId
} from '../validation/visaReconValidation.js';

import './VisaReconParser.css';
import { useEffect, useState } from 'react';

export default function VisaReconParser() {
	const [fieldErrors, setFieldErrors] = useState({
		pan: '',
		tranTime: '',
		traceId: '',
		rrn: '',
		stan: '',
		amount: '',
		merchantType: '',
		acquirerId: ''
	});

	const handleValidation = (event, field, validator) => {

		const result = validator(event.target.value);

		event.target.value = result.value;

		setFieldErrors((previous) => ({
			...previous,
			[field]: result.error
		}));

	};
	useEffect(() => {
		// Existing scripts already initialized.
		if (window.visaReconInitialized) {
			return;
		}


		const loadScript = (src) => {
			return new Promise((resolve, reject) => {
				const script = document.createElement('script');

				script.src = src;
				script.onload = resolve;
				script.onerror = reject;
				document.body.appendChild(script);
			});
		};

		const initializeParser = async () => {
			try {
				// Load dependencies in the ORIGINAL order.
				await loadScript('/visa-parser/ctf-template.js');
				await loadScript('/visa-parser/mapping.js');
				await loadScript('/visa-parser/app.js');
				window.visaReconInitialized = true;
				console.log('VISA Recon parser initialized successfully.');
			}
			catch (error) {
				console.error('Unable to initialize VISA Recon parser:', error);
			}
		};

		initializeParser();
	}, []);

	return (
		<div className="visa-recon-page">

			{/* PAGE HEADER */}
			<section className="recon-page-header">
				<div>
					<p className="recon-eyebrow">VISA / RECONSTRUCTION WORKSPACE</p>
					<h1>VISA Recon Parser</h1>
					<p className="recon-description">Patch a known-good CTF template using transaction values.All processing remains local to the existing VISA Recon engine.
					</p>
				</div>

				<div className="system-status">
					<span className="status-dot" />
					<span>Parser Ready</span>
				</div>
			</section>


			{/* EXISTING SAFEGUARD */}

			<section className="recon-notice">
				<div className="notice-icon">!</div>

				<div>
					<strong>Test-run safeguard</strong>

					<p>
						Output is template-preserving. Mappings marked for verification
						should be compared with the approved Visa PDF and CTF before use.
					</p>
				</div>
			</section>


			{/* EXISTING FORM */}

			<div className="recon-workspace">

				<form
					id="recon-form"
					className="recon-form-panel"
					noValidate
				>

					<div className="panel-heading">
						<div>
							<p className="panel-eyebrow">
								TRANSACTION SOURCE
							</p>

							<h2>Transaction Details</h2>
						</div>

						<div className="panel-step">
							Step 01
						</div>
					</div>


					<p className="panel-description">
						Enter the transaction values to be placed into the approved
						CTF records.
					</p>


					<div className="recon-fields">

						{/* PAN */}

						<div className="recon-field">
							<label htmlFor="pan">
								Card Number
								<span className="required">*</span>
							</label>

							<span className="field-meta">
								DB column: full PAN source to be confirmed ·
								ISO: DE2 · V22200 97–115
							</span>

							<input id="pan" inputMode="numeric" placeholder="Enter card number" onInput={(event) =>
								handleValidation(
									event,
									'pan',
									validatePan
								)
							}

								className={fieldErrors.pan ? 'input-error' : ''}
							/>

							{fieldErrors.pan && (
								<span className="field-error">
									{fieldErrors.pan}
								</span>
							)}
						</div>


						{/* TRAN TIME */}

						<div className="recon-field">
							<label htmlFor="tranTime">
								Transaction Date and Time
								<span className="required">*</span>
							</label>

							<span className="field-meta">
								DB column: TranTime · parses to V22200 and V22210
								dates/times
							</span>

							<input
								id="tranTime"
								placeholder="Enter the value from TranTime"
							/>
						</div>


						{/* TRACE ID */}

						<div className="recon-field">
							<label htmlFor="traceId">
								Transaction Identifier / TraceId
								<span className="required">*</span>
							</label>

							<span className="field-meta">
								DB column: TraceId · ISO: DE62.2 · V22200 44–58
							</span>

							<input
								id="traceId"
								inputMode="numeric"

								onInput={(event) =>
									handleValidation(
										event,
										'traceId',
										validateTraceId
									)
								}

								className={
									fieldErrors.traceId
										? 'input-error'
										: ''
								}
							/>

							{fieldErrors.traceId && (
								<span className="field-error">
									{fieldErrors.traceId}
								</span>
							)}
						</div>


						{/* RRN */}

						<div className="recon-field">
							<label htmlFor="rrn">
								RRN
								<span className="required">*</span>
							</label>

							<span className="field-meta">
								DB column: RetrievalReferenceNumber ·
								ISO: DE37 · V22200 63–74
							</span>

							<input
								id="rrn"
								inputMode="numeric"
								placeholder="Enter RRN"
							/>
						</div>


						{/* STAN */}

						<div className="recon-field">
							<label htmlFor="stan">
								STAN
								<span className="required">*</span>
							</label>

							<span className="field-meta">
								DB column: SystemTraceAuditNumber ·
								ISO: DE11 · V22200 75–80
							</span>

							<input
								id="stan"
								inputMode="numeric"

								onInput={(event) =>
									handleValidation(
										event,
										'stan',
										validateSTAN
									)
								}

								className={
									fieldErrors.stan
										? 'input-error'
										: ''
								}
							/>

							{fieldErrors.stan && (
								<span className="field-error">
									{fieldErrors.stan}
								</span>
							)}
						</div>


						{/* AMOUNT */}

						<div className="recon-field">
							<label htmlFor="amount">
								Transaction Amount USD
								<span className="required">*</span>
							</label>

							<span className="field-meta">
								DB column: TransactionAmount · ISO: DE4 ·
								encoded automatically using the configured amount rule
							</span>

							<input
								id="amount"
								inputMode="decimal"
								placeholder="Enter transaction amount"
							/>
						</div>


						{/* MERCHANT TYPE */}

						<div className="recon-field">
							<label htmlFor="merchantType">
								Merchant Type
							</label>

							<span className="field-meta">
								DB column: MerchantType ·
								ISO: DE18 · V22220 15–18
							</span>

							<input
								id="merchantType"
								inputMode="numeric"
								placeholder="Enter merchant type if available"
							/>
						</div>


						{/* ACQUIRER ID */}

						<div className="recon-field">
							<label htmlFor="acquirerId">
								Acquiring Institution ID
							</label>

							<span className="field-meta">
								DB column: AcquiringInsitutionIDCode ·
								ISO: DE32 · V22210 19–29
							</span>

							<input
								id="acquirerId"
								inputMode="numeric"
								placeholder="Enter institution ID if available"
							/>
						</div>

					</div>


					{/* GENERATION OPTIONS */}

					<div className="generation-section">

						<div className="panel-heading">
							<div>
								<p className="panel-eyebrow">
									GENERATION OPTIONS
								</p>

								<h2>Record Controls</h2>
							</div>
						</div>


						<label className="recon-checkbox">

							<input
								id="patchV22260"
								type="checkbox"
								defaultChecked
							/>

							<span className="custom-checkbox" />

							<span>
								<strong>Update V22260 Amounts</strong>

								<small>
									Uses the included template's existing V22260 record.
								</small>
							</span>

						</label>


						{/* EXISTING SUBMIT */}

						<div className="form-actions">

							<button
								className="generate-button"
								type="submit"
							>
								<span>Validate and Generate</span>
								<span className="button-arrow">→</span>
							</button>

						</div>

					</div>

				</form>


				{/* EXISTING RESULTS */}

				<aside
					className="generation-review"
					aria-live="polite"
				>

					<div className="panel-heading">

						<div>
							<p className="panel-eyebrow">
								GENERATION REVIEW
							</p>

							<h2>Recon Output Status</h2>
						</div>

						<div className="review-indicator">
							LIVE
						</div>

					</div>


					{/* EXISTING app.js TARGET */}

					<div
						id="summary"
						className="summary-panel"
					>
						<div className="empty-state">

							<div className="empty-icon">
								◌
							</div>

							<h3>Ready for Input</h3>

							<p>
								Enter transaction values and generate
								the VISA Recon output.
							</p>

						</div>
					</div>


					{/* EXISTING app.js TARGET */}

					<div
						id="derived"
						className="derived-panel"
					/>


					{/* EXISTING app.js TARGET */}

					<div
						id="issues"
						className="issues-panel"
					/>


					{/* EXISTING app.js TARGET */}

					<div
						id="actions"
						hidden
						className="output-actions"
					>

						<button
							id="copy"
							type="button"
							className="secondary-button"
						>
							Copy Output
						</button>


						<button
							id="download"
							type="button"
							className="secondary-button"
						>
							Download CTF
						</button>


						<button
							id="download-report"
							type="button"
							className="secondary-button"
						>
							Audit Report
						</button>

					</div>

				</aside>

			</div>


			{/* OUTPUT */}

			<section className="output-workspace">

				<div className="output-header">

					<div>
						<p className="panel-eyebrow">
							GENERATED RECORDS
						</p>

						<h2>Generated Fixed-Width Output</h2>
					</div>

					<span className="output-badge">
						CTF OUTPUT
					</span>

				</div>


				{/* EXISTING app.js TARGET */}

				<textarea
					id="output"
					rows="13"
					readOnly
					placeholder="Validated output appears here."
				/>

			</section>

		</div>
	);
}