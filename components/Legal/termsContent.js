// The legal text of the Terms page. The table of contents and numbering on the page come from this list.
export const TERMS_GROUPS = [
    { id: 'act-1', label: 'Act I · Registration & Entry' },
    { id: 'act-2', label: 'Act II · Conduct & Safety' },
    { id: 'act-3', label: 'Act III · Payments, Data & Governance' },
]

export const TERMS_CLAUSES = [
    {
        id: 'registration-and-eligibility',
        look: 'card',
        num: '01',
        group: 'act-1',
        title: 'Registration and Eligibility',
        content: (
            <>
                <p>
                    <strong>1.1.</strong> All participants must complete their registration through the official
                    registration portal or other channels authorised by the Anwesha Organising Committee.
                </p>
                <p>
                    <strong>1.2.</strong> Participants are required to provide accurate and complete information,
                    including their full name, contact details, email address, institution and other details requested
                    during registration.
                </p>
                <p>
                    <strong>1.3.</strong> Registration is considered valid only after successful submission of the
                    required information and confirmation by the organising team.
                </p>
                <div>
                    <p>
                        <strong>1.4.</strong> Student participants may be required to submit clear and legible soft
                        copies of the following identification documents during registration:
                    </p>
                    <ul>
                        <li>Valid College Identity Card.</li>
                        <li>Aadhaar Card (preferably Masked Aadhaar).</li>
                    </ul>
                </div>
                <p>
                    <strong>1.5.</strong> The submitted documents must contain sufficient information to establish the
                    participant&apos;s identity. The organising team may request additional information or alternative
                    identification documents wherever necessary.
                </p>
                <p>
                    <strong>1.6.</strong> Submission of incorrect, misleading, incomplete or fraudulent information may
                    result in cancellation of registration and denial of entry.
                </p>
            </>
        ),
    },
    {
        id: 'identity-verification',
        look: 'ticket',
        art: 'statue',
        num: '02',
        group: 'act-1',
        title: 'Identity Verification',
        content: (
            <>
                <p>
                    <strong>2.1.</strong> Student participants must carry their original college identity card and a
                    valid government-issued identity document during the festival for verification purposes, wherever
                    required.
                </p>
                <p>
                    <strong>2.2.</strong> The submitted soft copies of the College ID and Aadhaar Card must correspond
                    to the participant presenting themselves for verification.
                </p>
                <p>
                    <strong>2.3.</strong> The organising committee reserves the right to verify the submitted
                    identification documents and request physical verification at designated checkpoints.
                </p>
                <p>
                    <strong>2.4.</strong> Screenshots, photocopies or digital representations may be accepted only where
                    explicitly permitted by the organising committee.
                </p>
                <p>
                    <strong>2.5.</strong> The organising committee reserves the right to deny entry if a participant
                    fails to establish their identity or if discrepancies are found in the submitted documents.
                </p>
                <p>
                    <strong>2.6.</strong> Registration credentials, QR codes and identification passes are strictly
                    non-transferable and must not be shared with any other individual.
                </p>
            </>
        ),
    },
    {
        id: 'passes-and-entry',
        look: 'ledger',
        num: '03',
        group: 'act-1',
        title: 'Passes and Entry',
        content: (
            <>
                <p>
                    <strong>3.1.</strong> Participants must possess a valid Anwesha 2027 registration or pass to access
                    the festival premises and designated event areas.
                </p>
                <p>
                    <strong>3.2.</strong> Entry privileges shall be determined by the type of pass purchased and the
                    access permissions associated with it.
                </p>
                <p>
                    <strong>3.3.</strong> Participants must adhere to the entry timings, designated entry points and
                    verification procedures communicated by the organising committee.
                </p>
                <p>
                    <strong>3.4.</strong> All participants are subject to routine security checks at campus entry
                    points.
                </p>
                <p>
                    <strong>3.5.</strong> Possession of a valid registration confirmation does not guarantee access to
                    restricted areas, backstage facilities, artist zones, VIP sections or other specially designated
                    spaces.
                </p>
                <p>
                    <strong>3.6.</strong> The organising committee reserves the right to temporarily restrict entry or
                    regulate participant movement in response to crowd conditions, security requirements or
                    administrative instructions.
                </p>
                <p>
                    <strong>3.7.</strong> Participants must follow all instructions issued by authorised security
                    personnel, institute authorities and designated festival officials.
                </p>
            </>
        ),
    },
    {
        id: 'accommodation',
        look: 'letter',
        art: 'bird',
        num: '04',
        group: 'act-1',
        title: 'Accommodation',
        content: (
            <>
                <p>
                    <strong>4.1.</strong> Accommodation shall be provided only to participants who have successfully
                    registered for an accommodation-inclusive pass and have received an official allotment confirmation.
                </p>
                <p>
                    <strong>4.2.</strong> Accommodation allotments shall be subject to availability and verification by
                    the organising committee.
                </p>
                <p>
                    <strong>4.3.</strong> Participants must stay only in the accommodation facility officially allotted
                    to them.
                </p>
                <p>
                    <strong>4.4.</strong> Participants holding passes without accommodation are strictly prohibited from
                    entering hostel premises or other residential areas.
                </p>
                <p>
                    <strong>4.5.</strong> Accommodation privileges are personal and non-transferable. Sharing,
                    exchanging or transferring accommodation allotments is not permitted.
                </p>
                <p>
                    <strong>4.6.</strong> Participants must maintain discipline, cleanliness and decorum within the
                    allotted accommodation facilities and respect the rules of the institute.
                </p>
                <p>
                    <strong>4.7.</strong> Any damage to institute property or hostel facilities caused by a participant
                    may result in appropriate disciplinary or financial action, as determined by the competent
                    authorities.
                </p>
            </>
        ),
    },
    {
        id: 'code-of-conduct',
        look: 'bare',
        num: '05',
        group: 'act-2',
        title: 'Code of Conduct',
        content: (
            <>
                <p>
                    <strong>5.1.</strong> All participants are expected to maintain appropriate conduct and respect the
                    dignity, safety and rights of fellow participants, artists, guests, students and institute
                    personnel.
                </p>
                <p>
                    <strong>5.2.</strong> Harassment, discrimination, bullying, intimidation, physical altercations or
                    any form of inappropriate behaviour will not be tolerated.
                </p>
                <p>
                    <strong>5.3.</strong> Participants must not engage in activities that disrupt festival proceedings,
                    damage property or compromise the safety of others.
                </p>
                <p>
                    <strong>5.4.</strong> Consumption, possession or distribution of prohibited substances, including
                    alcohol and narcotic drugs, within the institute premises is strictly prohibited.
                </p>
                <p>
                    <strong>5.5.</strong> Participants must not carry weapons, explosives, hazardous materials or any
                    other prohibited items onto the campus.
                </p>
                <p>
                    <strong>5.6.</strong> Any form of vandalism, theft, misappropriation of property or deliberate
                    damage to institute or festival infrastructure may lead to immediate removal from the premises and
                    further action under applicable institutional rules.
                </p>
                <p>
                    <strong>5.7.</strong> Participants are expected to cooperate with volunteers, security personnel and
                    institute authorities throughout the festival.
                </p>
            </>
        ),
    },
    {
        id: 'event-access-and-participation',
        look: 'card',
        num: '06',
        group: 'act-2',
        title: 'Event Access and Participation',
        content: (
            <>
                <p>
                    <strong>6.1.</strong> Entry to individual events, performances, competitions and activities may be
                    subject to separate eligibility criteria, registration requirements or capacity restrictions.
                </p>
                <p>
                    <strong>6.2.</strong> Certain events may require additional passes, prior registration or specific
                    permissions.
                </p>
                <p>
                    <strong>6.3.</strong> The organising committee reserves the right to regulate audience entry
                    depending on venue capacity and safety requirements.
                </p>
                <p>
                    <strong>6.4.</strong> Access to backstage areas, green rooms, technical zones, artist holding areas
                    and other restricted spaces is strictly prohibited unless specifically authorised.
                </p>
                <p>
                    <strong>6.5.</strong> Participants must adhere to the schedules and instructions announced by the
                    organising committee.
                </p>
                <p>
                    <strong>6.6.</strong> The organising committee reserves the right to modify event schedules, venues,
                    performances or programme arrangements when circumstances require.
                </p>
            </>
        ),
    },
    {
        id: 'safety-and-security',
        look: 'ledger',
        num: '07',
        group: 'act-2',
        title: 'Safety and Security',
        content: (
            <>
                <p>
                    <strong>7.1.</strong> Participants must comply with all campus security protocols and safety
                    instructions communicated during the festival.
                </p>
                <p>
                    <strong>7.2.</strong> Unauthorised entry into restricted, residential, technical or administrative
                    areas is strictly prohibited.
                </p>
                <p>
                    <strong>7.3.</strong> Participants must not obstruct emergency exits, access corridors or designated
                    movement routes.
                </p>
                <p>
                    <strong>7.4.</strong> Any suspicious activity, unattended object, medical emergency or safety
                    concern must be immediately reported to the nearest authorised volunteer or security personnel.
                </p>
                <p>
                    <strong>7.5.</strong> The institute authorities and organising committee reserve the right to
                    restrict, suspend or cancel any event or activity if required due to security concerns, adverse
                    weather, emergencies or other unforeseen circumstances.
                </p>
                <p>
                    <strong>7.6.</strong> Participants must cooperate during security checks, emergency procedures and
                    evacuation instructions.
                </p>
            </>
        ),
    },
    {
        id: 'personal-belongings-and-property',
        look: 'letter',
        num: '08',
        group: 'act-2',
        title: 'Personal Belongings and Property',
        content: (
            <>
                <p>
                    <strong>8.1.</strong> Participants are responsible for the safety and security of their personal
                    belongings throughout the festival.
                </p>
                <p>
                    <strong>8.2.</strong> The organising committee shall not be responsible for the loss, theft or
                    damage of personal items, including mobile phones, laptops, wallets, accessories or other valuables,
                    except where liability is established under applicable law.
                </p>
                <p>
                    <strong>8.3.</strong> Participants are advised not to carry unnecessary valuables or leave their
                    belongings unattended.
                </p>
                <p>
                    <strong>8.4.</strong> Any property damage attributable to a participant may be reported to the
                    appropriate institute authorities for further action.
                </p>
            </>
        ),
    },
    {
        id: 'photography-videography-and-media',
        look: 'ticket',
        art: 'camera',
        num: '09',
        group: 'act-2',
        title: 'Photography, Videography and Media',
        content: (
            <>
                <p>
                    <strong>9.1.</strong> Anwesha 2027 may involve photography, videography and other forms of media
                    coverage for documentation, promotional and archival purposes.
                </p>
                <p>
                    <strong>9.2.</strong> Participants may appear in photographs, recordings and other media captured
                    during publicly accessible festival activities.
                </p>
                <p>
                    <strong>9.3.</strong> The organising committee may use such material for official festival
                    documentation and promotional communication, subject to applicable law and institutional policies.
                </p>
                <p>
                    <strong>9.4.</strong> Participants must respect any photography or recording restrictions imposed by
                    event organisers, artists or institute authorities.
                </p>
            </>
        ),
    },
    {
        id: 'payments-cancellations-and-refunds',
        look: 'card',
        num: '10',
        group: 'act-3',
        title: 'Payments, Cancellations and Refunds',
        content: (
            <>
                <p>
                    <strong>10.1.</strong> All registration and pass payments must be made through officially authorised
                    payment channels.
                </p>
                <p>
                    <strong>10.2.</strong> Participants must retain their payment confirmation or transaction reference
                    for future verification.
                </p>
                <p>
                    <strong>10.3.</strong> A registration or payment confirmation does not authorise entry unless the
                    corresponding registration has been successfully verified.
                </p>
                <p>
                    <strong>10.4.</strong> The applicable refund, cancellation and transfer policy shall be communicated
                    through the official registration portal and shall govern requests relating to cancellations or
                    changes.
                </p>
                <p>
                    <strong>10.5.</strong> Any suspected fraudulent transaction, duplicate registration or payment
                    discrepancy must be reported to the organising committee through the official communication
                    channels.
                </p>
            </>
        ),
    },
    {
        id: 'personal-information-and-data-handling',
        look: 'ledger',
        num: '11',
        group: 'act-3',
        title: 'Personal Information and Data Handling',
        content: (
            <>
                <p>
                    <strong>11.1.</strong> Information collected during registration, including personal details,
                    College ID copies and Aadhaar-related documents, shall be used only for legitimate festival-related
                    purposes such as registration processing, identity verification, access management, security and
                    administration.
                </p>
                <p>
                    <strong>11.2.</strong> Participants are encouraged to submit Masked Aadhaar wherever Aadhaar
                    verification is required. The organising committee shall avoid collecting or retaining unnecessary
                    Aadhaar details.
                </p>
                <p>
                    <strong>11.3.</strong> Access to submitted personal information and identification documents shall
                    be restricted to authorised personnel involved in registration, verification, security and festival
                    administration.
                </p>
                <p>
                    <strong>11.4.</strong> Submitted documents shall be handled securely and in accordance with
                    applicable data protection laws and institutional policies.
                </p>
                <p>
                    <strong>11.5.</strong> Participants are expected to ensure that the information and documents
                    submitted by them are genuine and accurate.
                </p>
                <p>
                    <strong>11.6.</strong> Participants may contact the organising committee through its official
                    communication channels for queries concerning their registration information.
                </p>
            </>
        ),
    },
    {
        id: 'changes-and-administrative-authority',
        look: 'bare',
        art: 'dancer',
        num: '12',
        group: 'act-3',
        title: 'Changes and Administrative Authority',
        content: (
            <>
                <p>
                    <strong>12.1.</strong> The Anwesha Organising Committee reserves the right to amend, update or
                    introduce additional provisions to these Terms &amp; Conditions when necessary.
                </p>
                <p>
                    <strong>12.2.</strong> Any changes shall be communicated through the official Anwesha communication
                    channels or registration portal.
                </p>
                <p>
                    <strong>12.3.</strong> All participants must comply with applicable instructions issued by IIT Patna
                    authorities and authorised festival representatives.
                </p>
                <p>
                    <strong>12.4.</strong> Decisions concerning campus security, access restrictions, emergency response
                    and institutional discipline shall remain subject to the authority of the competent institute
                    authorities.
                </p>
                <p>
                    <strong>12.5.</strong> Any matter not expressly covered under these Terms &amp; Conditions shall be
                    addressed in accordance with applicable institutional policies and directions of the competent
                    authorities.
                </p>
            </>
        ),
    },
    {
        id: 'acceptance-of-terms',
        look: 'poster',
        num: '13',
        group: 'act-3',
        title: 'Acceptance of Terms & Conditions',
        content: (
            <>
                <p>
                    By completing the registration process for Anwesha 2027, participants acknowledge that they have
                    read, understood and agreed to abide by these Terms &amp; Conditions.
                </p>
                <p>
                    Failure to comply with the above provisions may result in denial of entry, withdrawal of access
                    privileges, cancellation of registration or further action in accordance with applicable
                    institutional rules.
                </p>
            </>
        ),
    },
]
