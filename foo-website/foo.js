class Foo {
  constructor() {
    this.apiBase = 'http://localhost:3000';
    this.currentCustomerId = 1;
    this.pollEveryMs = 3000;

    $(document).ready(() => {
      this.mount();
    });
  }

  mount() {
    $('#customer-select').val(String(this.currentCustomerId));

    $('#customer-select').on('change', () => {
      this.currentCustomerId = Number($('#customer-select').val());
      $('#messages').empty();
      this.refresh();
    });

    $('#send-form').on('submit', (e) => {
      e.preventDefault();
      this.sendMessage();
    });

    this.refresh();
    setInterval(() => this.refresh(), this.pollEveryMs);
  }

  threadCustomerId(message) {
    if (message.customer_id) {
      return Number(message.customer_id);
    }
    return Number(message.user_id);
  }

  refresh() {
    return $.getJSON(`${this.apiBase}/messages`)
      .then((data) => {
        const messages = ((data && data.messages) || []).filter(
          (m) => this.threadCustomerId(m) === this.currentCustomerId
        );
        this.renderMessages(messages);
      })
      .catch(() => {
        $('#messages').text('Unable to load messages. Is the backend running on :3000?');
      });
  }

  sendMessage() {
    const content = String($('#message-input').val() || '').trim();
    if (!content) return;

    $('#message-input').val('');

    return $.ajax({
      url: `${this.apiBase}/messages`,
      method: 'POST',
      contentType: 'application/json',
      data: JSON.stringify({
        user_id: this.currentCustomerId,
        customer_id: this.currentCustomerId,
        content,
      }),
    })
      .then(() => this.refresh())
      .catch(() => {
        $('#messages').append(`<div class="text-danger">Failed to send message.</div>`);
      });
  }

  renderMessages(messages) {
    const rows = messages.map((m) => {
      const who = m.user && m.user.email ? m.user.email : `User ${m.user_id}`;
      const safe = String(m.content).replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return `<div class="chat-row"><strong>${who}:</strong> ${safe}</div>`;
    });
    $('#messages').html(rows.join('') || '<div class="text-muted">No messages yet.</div>');
  }
}
