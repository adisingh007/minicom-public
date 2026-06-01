class Bar {
  constructor() {
    this.apiBase = 'http://localhost:3000';
    this.agentUserId = 2;
    this.pollEveryMs = 3000;
    this.activeCustomerId = null;
    this.allMessages = [];

    $(document).ready(() => {
      this.mount();
    });
  }

  mount() {
    $('#send-form').on('submit', (e) => {
      e.preventDefault();
      this.sendMessage();
    });

    $('#customer-items').on('click', 'li', (e) => {
      const customerId = Number($(e.currentTarget).data('customer-id'));
      this.setActiveCustomer(customerId);
    });

    this.refresh();
    setInterval(() => this.refresh(), this.pollEveryMs);
  }

  setActiveCustomer(customerId) {
    this.activeCustomerId = customerId;
    $('#message-input').prop('disabled', false);
    $('#send-button').prop('disabled', false);
    this.renderCustomerList();
    this.renderActiveThread();
  }

  threadCustomerId(message) {
    if (message.customer_id) {
      return Number(message.customer_id);
    }
    if (Number(message.user_id) !== this.agentUserId) {
      return Number(message.user_id);
    }
    return null;
  }

  belongsToThread(message, customerId) {
    return this.threadCustomerId(message) === Number(customerId);
  }

  refresh() {
    return $.getJSON(`${this.apiBase}/messages`)
      .then((data) => {
        this.allMessages = (data && data.messages) || [];
        this.renderCustomerList();

        if (!this.activeCustomerId) {
          const customers = this.getCustomerIds();
          if (customers.length > 0) {
            this.setActiveCustomer(customers[0]);
            return;
          }
        }

        this.renderActiveThread();
      })
      .catch(() => {
        $('#messages').text('Unable to load messages. Is the backend running on :3000?');
      });
  }

  getCustomerIds() {
    const ids = new Set();
    this.allMessages.forEach((m) => {
      const customerId = this.threadCustomerId(m);
      if (customerId) {
        ids.add(customerId);
      }
    });
    return Array.from(ids).sort((a, b) => a - b);
  }

  getCustomerLabel(customerId) {
    const sample = this.allMessages.find((m) => this.threadCustomerId(m) === customerId);
    if (sample && sample.user && Number(sample.user_id) === Number(customerId)) {
      return sample.user.email;
    }
    if (customerId === 1) return 'customer.a@example.com';
    if (customerId === 3) return 'customer.b@example.com';
    return `Customer ${customerId}`;
  }

  renderCustomerList() {
    const customerIds = this.getCustomerIds();
    if (customerIds.length === 0) {
      $('#customer-items').html('<li class="list-group-item text-muted">No customers yet</li>');
      return;
    }

    const items = customerIds.map((id) => {
      const active = Number(this.activeCustomerId) === Number(id) ? 'active' : '';
      const label = this.getCustomerLabel(id);
      const preview = this.allMessages
        .filter((m) => this.belongsToThread(m, id))
        .slice(-1)[0];
      const snippet = preview ? String(preview.content).slice(0, 40) : '';
      return `<li class="list-group-item ${active}" data-customer-id="${id}">
        <strong>${label}</strong><br><small>${snippet}</small>
      </li>`;
    });

    $('#customer-items').html(items.join(''));
  }

  renderActiveThread() {
    if (!this.activeCustomerId) {
      $('#active-customer-label').text('Select a customer');
      $('#messages').html('<div class="text-muted">No customer selected.</div>');
      return;
    }

    const label = this.getCustomerLabel(this.activeCustomerId);
    $('#active-customer-label').text(`Chat with ${label}`);

    const threadMessages = this.allMessages.filter((m) =>
      this.belongsToThread(m, this.activeCustomerId)
    );

    const rows = threadMessages.map((m) => {
      const who = m.user && m.user.email ? m.user.email : `User ${m.user_id}`;
      const safe = String(m.content).replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return `<div class="chat-row"><strong>${who}:</strong> ${safe}</div>`;
    });

    $('#messages').html(rows.join('') || '<div class="text-muted">No messages in this thread yet.</div>');
  }

  sendMessage() {
    if (!this.activeCustomerId) return;

    const content = String($('#message-input').val() || '').trim();
    if (!content) return;

    $('#message-input').val('');

    return $.ajax({
      url: `${this.apiBase}/messages`,
      method: 'POST',
      contentType: 'application/json',
      data: JSON.stringify({
        user_id: this.agentUserId,
        customer_id: this.activeCustomerId,
        content,
      }),
    })
      .then(() => this.refresh())
      .catch(() => {
        $('#messages').append(`<div class="text-danger">Failed to send message.</div>`);
      });
  }
}
