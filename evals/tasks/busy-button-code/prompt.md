Write an invite form as one React component in TSX, in a file named
`invite.tsx`. It has an email field and a Send invite button. Submitting calls
`sendInvite(email)`, a function that returns a promise and takes about two
seconds. While it is pending the user must see that the invite is being sent,
and pressing the button again, or pressing Enter in the email field, must not
send a second invite. Use the Diorama UI components, imported from `@/ui/*`,
and style with Tailwind classes.
