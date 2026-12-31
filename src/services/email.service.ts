interface EmailPayload {
    to: string;
    subject: string;
    text: string;
}

const sendEmail = async (payload: EmailPayload): Promise<void> => {
    // Replace with an SMTP / transactional email provider in production.
    console.info(
        `[Email] To: ${payload.to} | Subject: ${payload.subject} | ${payload.text}`,
    );
};

export const emailService = {
    sendEmail,
};
