from datetime import date

def check_escalation(bug):

    if bug.deadline and bug.deadline < date.today() and bug.status != "Closed":
        return True

    return False

